<?php
// php tests/card_image_loading.php <Twig autoload> <report.json>
// Real Twig renders: media selection and image fallbacks may change; all other
// card content, prices, URLs, order, attributes and service calls must not.
require $argv[1];
require_once __DIR__.'/card_markup_contract.php';
require_once __DIR__.'/list-fixtures.php';
require_once __DIR__.'/../src/Extensions/Base_Extension.php';
error_reporting(E_ALL & ~E_DEPRECATED & ~E_USER_DEPRECATED);
function imageCheck($condition, $message) { if (!$condition) throw new RuntimeException($message); }
class ImageCardFixture {
    public $lang, $dictionary=[], $calls=[], $itemUrl;
    function __construct($lang) {
        $this->lang=$lang;
        foreach (['de',$lang] as $language) foreach (file(__DIR__.'/../resources/lang/'.$language.'/Template.properties') as $line) {
            if (preg_match('/^([\w.-]+)\s*=\s*(.*)$/u',trim($line),$m)) $this->dictionary[$m[1]]=$m[2];
        }
    }
    function count($key) { $this->calls[$key]=($this->calls[$key]??0)+1; }
    function trans($key) { $this->count('trans'); $parts=explode('::Template.',$key);return $this->dictionary[end($parts)]??$key; }
    function path($name) { $this->count('path');return '/fixture/'.$name; }
    function partial($name) { return $name === 'page-metadata' ? 'meta' : 'layout'; }
    function config($key) { return ['Ceres.pagination.rowsPerPage'=>'3', 'Ceres.pagination.columnsPerPage'=>4][$key] ?? ''; }
    function noop() { return ''; }
    function url($data) { $this->count('itemURL');return $this->itemUrl ?? '/'.$this->lang.'/product-'.$data['variation']['itemId'].'/'; }
    function name($data) { $this->count('itemName');return $data['texts']['name1']; }
    function attributes($id) { $this->count('attributes');return ['wishChoices'=>['rows'=>[10000+$id=>[true,[]]],'names'=>[]],'attributes'=>[['type'=>'box','values'=>[['position'=>1,'name'=>'M'],['position'=>2,'name'=>'L & XL']]]]]; }
    function batch($ids) { $this->count('batch');$maps=[];foreach($ids as $id)$maps[$id]=$this->attributes($id);return $maps; }
    function order($rows,$key) { usort($rows,function($a,$b)use($key){return $a[$key]<=>$b[$key];});return $rows; }
}
class ImageCardServices {
    public $checkout,$localizationRepository;
    function __construct($lang) {
        $this->checkout=new class { function getCurrencyData(){return ['name'=>'EUR'];} };
        $this->localizationRepository=new class($lang) { private $lang;function __construct($lang){$this->lang=$lang;}function getLanguage(){return $this->lang;} };
    }
}
function imageEnvironment($baseline, $fixture) {
    $names=['Category.Item.CategoryItem','Category.Item.CategoryItemContent','Category.Item.Partials.CategoryListItem','Category.Item.Partials.CategoryListItem2','Category.Item.Partials.CategoryGridOnly','Category.Item.Partials.CategoryAttributes','Category.Item.Partials.AllItemsLink','Category.Macros.render-rating'];
    $names = array_merge($names, ['Category.Item.Partials.ResponsiveCardPhoto', 'Category.Item.Partials.TagListCards',
        'Category.Item.Partials.LiveShoppingGrid', 'Item.Partials.CrossSelling']);
    $templates=['layout'=>'{% block PageBody %}{% endblock %}','meta'=>''];
    foreach($names as $name){$relative=str_replace('.','/',$name).'.twig';$file=$baseline.'/'.$relative;if(!is_file($file))$file=__DIR__.'/../resources/views/'.$relative;$templates['GuardiansBasic::'.$name]=file_get_contents($file);}
    foreach(['Category.Item.Partials.Pagination','Category.Item.Partials.FacetFilter2','Category.Item.Partials.FacetFilter3'] as $name)$templates['GuardiansBasic::'.$name]='';
    foreach(['Ceres::PageDesign.Macros.LayoutContainer','Ceres::PageDesign.Macros.ItemName'] as $name)$templates[$name]='';
    $twig=new Twig\Environment(new Twig\Loader\ArrayLoader($templates));
    $extension = (new ReflectionClass(GuardiansBasic\Extensions\Base_Extension::class))->newInstanceWithoutConstructor();
    $twig->addFunction(new Twig\TwigFunction('getCardLinks',[$extension,'getCardLinks']));
    foreach(['trans'=>'trans','plugin_path'=>'path','getPartial'=>'partial','config'=>'config','component'=>'noop','queryString'=>'noop','getStorefrontLanguageRoutes'=>'noop','createSeoPage'=>'noop','getAttributesWithImages'=>'attributes','getCardAttributeMaps'=>'batch'] as $name=>$method)$twig->addFunction(new Twig\TwigFunction($name,[$fixture,$method]));
    foreach(['itemURL'=>'url','itemName'=>'name','orderByKey'=>'order'] as $name=>$method)$twig->addFilter(new Twig\TwigFilter($name,[$fixture,$method]));
    return $twig;
}
function imageItems($count,$lang,$missingThird=false,$offset=0) {
    $items=[];
    for($i=0;$i<$count;$i++){$id=100+$i+$offset;$items[]=['data'=>['item'=>['id'=>$id,'flagTwo'=>0,'manufacturer'=>['name'=>'11 project','logo'=>$i%3?'https://cdn02.outlet46.de/frontend/vendor/11-project.jpg':''],'feedbackCount'=>$i%2,'feedbackDecimal'=>3.7],'variation'=>['id'=>10000+$id,'itemId'=>$id],'texts'=>['name1'=>$lang.' Product "'.$id.'" & sizes'],'images'=>['all'=>$missingThird&&$i===2?[]:[['urlPreview'=>'/images/product-'.$id.'.jpg']]],'prices'=>['default'=>['unitPrice'=>['value'=>4.99,'formatted'=>'4,99 €']],'rrp'=>['unitPrice'=>['value'=>$i%4?19.99:null,'formatted'=>'19,99 €']]],'tags'=>$i%2?[['id'=>284]]:[]]];}
    return $items;
}
function imageContractWithoutResponsiveSources($html) {
    // libxml's HTML4 parser nests HTML5 <source> elements. Remove only the
    // intended opening tags before parsing, so removing a source cannot also
    // remove its following image or fallback from the invariant comparison.
    return cardMarkupContract(withoutCardResponsiveSources($html));
}
if (($argv[2] ?? '') === '--responsive-photos') {
    require __DIR__.'/fixtures/ResponsiveCardCases.php';
    return;
}
$rows=[]; $views=__DIR__.'/../resources/views';
foreach (['de','en','fr','it','es'] as $lang) {
    foreach (['category'=>'Category.Item.CategoryItem','content'=>'Category.Item.CategoryItemContent','home'=>'Category.Item.Partials.CategoryGridOnly'] as $kind=>$name) {
        foreach ([1,2] as $page) {
            $count=$kind==='home'?60:12;
            $offset=($page-1)*$count;
            $items=imageItems($count,$lang,false,$offset);
            $fixture=new ImageCardFixture($lang);
            $twig=imageEnvironment($views,$fixture);
            $ctx=['lang'=>$lang,'itemList'=>$items,'services'=>new ImageCardServices($lang),'category'=>['id'=>44,'parentCategoryId'=>0,'details'=>[['name'=>'Fixture']]],
                'currentPage'=>$page,'pageMax'=>3,'itemCountTotal'=>120,'request'=>new class {function get($key){return null;}},'prioritizeFirstCardImage'=>true,'isQuickView'=>true];
            $html=$twig->render('GuardiansBasic::'.$name,$ctx);
            $dom=cardMarkupDocument($html); $xp=new DOMXPath($dom); $cards=$xp->query('//*[@data-eg-item]');
            imageCheck($cards->length===$count,'Card count for '.$kind);
            foreach ($cards as $index=>$card) {
                imageCheck($card->getAttribute('data-eg-item')===(string)(100+$index+$offset),'Article order');
                $sources=$xp->query('.//picture//source[@media]',$card);
                $eligible=$kind!=='home' && $index>=2 && $index<=5 && !empty($items[$index]['data']['images']['all'][0]['urlPreview']);
                imageCheck($sources->length===($eligible?2:0),'Responsive candidates for '.$kind.'/'.$index);
                if ($eligible) imageCheck($sources->item(0)->getAttribute('media')==='(min-width: '.($index<4?768:1200).'px)','Breakpoint');
                $a=$xp->query('.//a[@href]',$card)->item(0); $button=$xp->query('.//button[@data-href]',$card)->item(0);
                imageCheck($a && $button && $button->getAttribute('data-href')===$a->getAttribute('href').'?quickViewItem=true','Quickview target');
            }
            if ($lang==='de' && $kind==='category') {
                $list=$xp->query('//*[contains(concat(" ",normalize-space(@class)," ")," category-product-list ")]')->item(0);
                imageCheck($list!==null,'Active grid missing');
                if ($page===1 && isset($argv[3])) {
                    $baseline=imageEnvironment($argv[3],new ImageCardFixture($lang));
                    $original=$baseline->render('GuardiansBasic::'.$name,$ctx);
                    $oldDom=cardMarkupDocument($original);
                    $before=(new DOMXPath($oldDom))->query('//*[contains(concat(" ",normalize-space(@class)," ")," category-product-list ")]')->item(0);
                    imageCheck($before!==null,'Baseline grid missing');
                    file_put_contents(dirname($argv[2]).'/cards-de-before.html',$oldDom->saveHTML($before));
                }
                file_put_contents(dirname($argv[2]).'/cards-de-'.($page===1?'after':'next').'.html',$dom->saveHTML($list));
            }
            $rows[]=[$lang,$kind,$page,$count];
        }
    }
}
$probe = new ImageCardFixture('fr');
$controlSource = file_get_contents($views.'/Item/Partials/WishListPicker.twig');
file_put_contents(dirname($argv[2]).'/wish-controls.html',imageEnvironment($views,new ImageCardFixture('de'))->createTemplate($controlSource)->render([]));
$probe->itemUrl='/fr/art/?ref=x%2By&Currency=USD&%63urrency=GBP&QuickViewItem=false#sizes';
$twig=imageEnvironment($views,$probe);
foreach (['CHF'=>'&currency=CHF','EUR'=>'',''=>''] as $currency=>$parameter) {
    $html=$twig->render('GuardiansBasic::Category.Item.Partials.CategoryListItem',[
        'item'=>imageItems(1,'fr',false,0)[0], 'currencycheck'=>$currency, 'services'=>new ImageCardServices('fr')]);
    $xp=new DOMXPath(cardMarkupDocument($html));
    foreach ($xp->query('//*[@data-eg-item]//a[@href]') as $link)
        imageCheck($link->getAttribute('href')==='/fr/art/?ref=x%2By'.$parameter.'#sizes','Currency on product link');
    imageCheck($xp->evaluate('string(//button/@data-href)')==='/fr/art/?ref=x%2By'.$parameter.'&quickViewItem=true#sizes','Currency on Quickview link');
}
file_put_contents($argv[2],json_encode($rows,JSON_THROW_ON_ERROR));
echo count($rows)." card grids rendered and checked\n";

// Compare complete Twig output, including whitespace, src/data-src and preload tags.
// For a measured A/B run, point O46_VENDOR_BASELINE_VIEWS at the pre-change views.
function vendorPathChecks($views, $baseline) {
    $fixture = new ImageCardFixture('de');
    $items = imageItems(50,'de');
    foreach ($items as &$item) {
        $item['data']['item']['manufacturer']['logo'] = 'https://cdn02.outlet46.de/frontend/vendor/sample.jpg';
    }
    unset($item);
    $context = [
        'lang'=>'de','services'=>new ImageCardServices('de'),'category'=>['id'=>44,'details'=>[['name'=>'Fixture']]],
        'currentPage'=>1,'pageMax'=>3,'request'=>new class {function get($key) {return null;}},
        'isQuickView'=>true,'currencycheck'=>'EUR','cardColumnClass'=>'col-6'
    ];
    $partial = 'GuardiansBasic::Category.Item.Partials.';
    $cases = [
        'tag-50'=>[$partial.'TagListCards',50,1,[]],
        'tag-50-eager'=>[$partial.'TagListCards',50,1,['cardEagerImages'=>true]],
        'tag-empty'=>[$partial.'TagListCards',0,0,[]],
        'tag-inherited-eager'=>[$partial.'TagListCards',50,0,['cardEagerImages'=>true,'cardVendorLogoBase'=>'/fixture/GuardiansBasic/images/vendors/']],
        'category-first'=>['GuardiansBasic::Category.Item.CategoryItem',50,1,[]],
        'category-next'=>['GuardiansBasic::Category.Item.CategoryItem',50,1,['currentPage'=>2]],
        'content-grid'=>['GuardiansBasic::Category.Item.CategoryItemContent',50,1,[]],
        'content-preloads'=>['content-preloads',2,1,[]],
        'item-list'=>['GuardiansBasic::ItemList.ItemListView',50,1,[]],
        'pdp-recommendations'=>['recommendations',4,1,[]],
        'grid-lazy'=>[$partial.'CategoryGridOnly',50,1,[]],
        'grid-eager'=>[$partial.'CategoryGridOnly',50,1,['cardEagerImages'=>true]],
        'standalone-lazy'=>[$partial.'CategoryListItem',1,1,[]],
        'standalone-eager'=>[$partial.'CategoryListItem2',1,1,[]],
        'external-only'=>[$partial.'TagListCards',50,1,[]],
        'standalone-external'=>[$partial.'CategoryListItem',1,0,[]],
        'standalone-empty-logo'=>[$partial.'CategoryListItem2',1,0,[]],
        'mixed-logos'=>[$partial.'TagListCards',4,1,[]]
    ];
    $results = [];
    foreach (array_filter(['before'=>$baseline,'after'=>$views]) as $version=>$source) {
        $twig = imageEnvironment($source,$fixture);
        $loader = $twig->getLoader();
        $loader->setTemplate('layout','{% block PartialHead %}{% endblock %}{% block PageBody %}{% endblock %}');
        $loader->setTemplate('meta','');
        foreach (['Category.Item.Partials.TagListCards','ItemList.ItemListView'] as $name) {
            $loader->setTemplate('GuardiansBasic::'.$name,file_get_contents($source.'/'.str_replace('.','/',$name).'.twig'));
        }
        $loader->setTemplate($partial.'FacetFilter','');
        $pdp = file_get_contents($source.'/Item/SingleItem.twig');
        $content = file_get_contents($source.'/Category/Content/CategoryContent.twig');
        imageCheck(preg_match('~\{% if crossSimiliar\|length > 0 %\}.*?\{% endfor %\}\s*</div>\s*</div>\s*\{% endif %\}~s',$pdp,$recommendations) === 1,'PDP recommendation block');
        $loader->setTemplate('recommendations',$recommendations[0]);
        $start = strpos($content,'{% set counter = 0 %}');
        $end = strpos($content,'{% endfor %}',$start);
        imageCheck($start !== false && $end !== false,'Content logo preload block');
        $loader->setTemplate('content-preloads',substr($content,$start,$end-$start+strlen('{% endfor %}')));
        foreach ($cases as $label=>[$template,$n,$expected,$extra]) {
            $list = array_slice($items,0,$n);
            if (in_array($label,['external-only','standalone-external','standalone-empty-logo'],true)) {
                foreach ($list as &$entry) $entry['data']['item']['manufacturer']['logo'] = $label === 'standalone-empty-logo' ? '' : 'https://fixture.test/external.svg';
                unset($entry);
            }
            if ($label === 'mixed-logos') {
                $list[0]['data']['item']['manufacturer']['logo'] = '';
                $list[1]['data']['item']['manufacturer']['logo'] = 'https://fixture.test/external.svg';
                $list[2]['data']['item']['manufacturer']['logo'] = '/local/brand.png';
            }
            $fixture->calls = [];
            $html = $twig->render($template,$extra+['itemList'=>$list,'itemListHomeTopSell'=>$list,
                'crossSimiliar'=>$list,'item'=>$list[0]??null]+$context);
            $calls = $fixture->calls['path'] ?? 0;
            if ($label === 'content-preloads') {
                imageCheck(substr_count($html,'href="/fixture/GuardiansBasic/images/vendors/sample.jpg"')===2,'Content preload targets');
            } else {
                imageCheck(substr_count($html,'data-eg-item="')===$n,'Rendered card count: '.$label);
            }
            if ($label === 'mixed-logos') {
                imageCheck(substr_count($html,'class="lozad cat-logo"')===3 && str_contains($html,'data-src="https://fixture.test/external.svg"')
                    && str_contains($html,'data-src="/local/brand.png"'),'Mixed logo URLs / lazy loading');
            }
            if ($version === 'after') {
                imageCheck($calls===$expected,$label.' expected '.$expected.' path resolutions, got '.$calls);
                if ($baseline) imageCheck($results[$label]['sha256']===hash('sha256',$html),'HTML changed: '.$label);
            }
            $results[$label][$version]=$calls;
            $results[$label]['sha256']=hash('sha256',$html);
        }
    }
    return $results;
}
$vendorBaseline = getenv('O46_VENDOR_BASELINE_VIEWS');
$vendorResults = vendorPathChecks($views,$vendorBaseline);
file_put_contents(dirname($argv[2]).'/vendor-logo-paths.json',json_encode($vendorResults,JSON_PRETTY_PRINT|JSON_THROW_ON_ERROR));
echo count($vendorResults).' vendor logo cases passed'.($vendorBaseline?' with byte-identical before/after HTML':'')."\n";
