<?php
// Render the actual entry templates with the same image projection as the list service.
$views = __DIR__.'/../../resources/views';
$fields = json_decode(file_get_contents($views.'/ResultFields/ListItem.fields.json'), true);
imageCheck(in_array('images.all.urlMiddle', $fields, true), 'List projection must request the Middle URL');
$imageFields = [];
foreach ($fields as $field) {
    if (strpos($field, 'images.all.') === 0) $imageFields[substr($field, 11)] = true;
}
$theme = json_decode(file_get_contents(__DIR__.'/../../plugin.json'), true)['name'];
$fixture = new ImageCardFixture('de');
$twig = imageEnvironment($views, $fixture);
$products = imageItems(1, 'de');
$live = new class {
    public $item;
    public function getLiveShoppingData($id) {
        return ['liveShopping'=>['toTime'=>time()+3600], 'item'=>$this->item];
    }
};
$services = new ImageCardServices('de');
$context = ['lang'=>'de', 'services'=>['checkout'=>$services->checkout, 'localizationRepository'=>$services->localizationRepository, 'LiveShopping'=>$live],
    'category'=>['id'=>44, 'parentCategoryId'=>0, 'details'=>[['name'=>'Kategorie']]], 'itemCountTotal'=>1, 'pageMax'=>2,
    'request'=>new class {public function get($name) {return null;}}, 'liveShoppingIds'=>[1], 'currencycheck'=>'EUR'];
$entries = ['category'=>'Category.Item.CategoryItem', 'search'=>'Category.Item.CategoryItem',
    'home'=>'Category.Item.Partials.TagListCards', 'live'=>'Category.Item.Partials.LiveShoppingGrid',
    'recommendation'=>'Item.Partials.CrossSelling', 'infinite'=>'Category.Item.CategoryItemContent'];
$output = [];
// Kappa source from the production HTML. The solar image metadata is from an archived
// ListItem response with S3 path, width, height and urlPreview only.
$base = 'https://cdn02.plentyone.com/gesikq7l45vs/item/images/';
foreach ([
    'kappa'=>[2352009, 'Kappa-Sport-Slip-5er-Mix-Deal.jpg', 0, 0],
    'png'=>[2350256, 'LA-GEAR-Damen-Hose-Beige-Mahagoni-Rosa.png', 1182, 1330],
    'previous'=>[2351456, '-B--SOLAR-GARTENKERZE-Modell-1-Pink.jpg', 1422, 1600],
    'alias'=>[2352009, 'Kappa-Sport-Slip-5er-Mix-Deal.jpg', 0, 0]
] as $case=>[$id,$file,$width,$height]) {
    $prefix = $case === 'alias' ? '//cdn02.outlet46.de/item/images/' : $base;
    $preview = $prefix.$id.'/preview/'.$file;
    $photo = ['path'=>'S3:'.$id.':'.$file, 'position'=>0, 'urlPreview'=>$preview];
    if ($width) { $photo['width']=$width; $photo['height']=$height; }
    if ($case !== 'previous') {
        // A distinct test filename detects silently reconstructing a supplied URL.
        $photo['urlMiddle'] = $prefix.$id.'/middle/'.($case === 'alias' ? 'projected-' : '').$file;
    }
    $products[0]['data']['images']['all'] = [array_intersect_key($photo, $imageFields)];
    $products[0]['data']['variation']['itemId'] = $id;
    $products[0]['data']['item']['id'] = $id;
    $live->item = $products[0]['data'];
    foreach ($entries as $entry=>$template) {
        $params = $context + ['itemList'=>$products, 'itemListHomeTopSell'=>$products, 'items'=>$products,
            'currentPage'=>$entry === 'infinite' ? 2 : 1, 'searchString'=>$entry === 'search' ? 'Kappa' : ''];
        $html = $twig->render($theme.'::'.$template, $params);
        // Keep the picture and its parser-time activation script. Omit unrelated page controls.
        imageCheck(preg_match('~<picture\b[^>]*>.*?</picture>\s*<picture data-eg-card-original>.*?</picture>(?:\s*<script>.*?</script>)?~s', $html, $m) === 1,
            "Missing picture for $entry/$case");
        $output[$case][$entry] = $m[0];
    }
}
// Render the same native PDP fallback and its parser-time activation used by the shop.
$single = file_get_contents($views.'/Item/SingleItem.twig');
imageCheck(preg_match('~<template data-eg-pdp-template.*?<picture data-eg-pdp-original>.*?</picture>~s', $single, $part) === 1, 'Missing PDP original');
$photo = ['width'=>1800, 'height'=>1600, 'url'=>$base.'2352009/full/kappa.jpg', 'urlMiddle'=>$base.'2352009/middle/kappa.jpg'];
$output['_pdp'] = $twig->createTemplate($part[0])->render(['mainImg'=>$photo,'articlePhotoPattern'=>'~[.]jpg$~','itemData'=>$products[0]['data']]);
echo json_encode($output, JSON_THROW_ON_ERROR);

