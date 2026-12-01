<?php

namespace Plenty\Modules\Webshop\ItemSearch\SearchPresets;

/** Records the validated options used by the ShopBuilder list. */
class CategoryItems
{
    public $options;

    public static function getSearchFactory($options)
    {
        $factory = new self();
        $factory->options = $options;
        return $factory;
    }
}
