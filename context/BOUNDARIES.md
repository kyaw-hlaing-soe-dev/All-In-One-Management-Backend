# Module boundaries

Auth manages owner sessions. Users owns the owner account. Shop owns single-shop settings. Catalog owns products, variants, categories and prices. Inventory alone writes stock. Orders alone writes order status. Telegram owns bot interactions and carts. Notifications delivers committed order events. Dashboard reads summaries.
