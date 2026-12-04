# Algolia configuration

This Go program updates the Algolia configuration behind the docs site search. It has two modes:

- **Index configs** set the ranking settings and synonyms of an Algolia index.
- **Crawler configs** set what the Algolia Crawler fetches and how it turns each page into search records.

Run every command from this directory. Run `go run .` on its own to list the commands.

## Index configs

Each file in `index_configs/` describes one index:

- `prod_docs.json`: The production index that the docs site searches.
- `test_docs.json`: A test index for trying changes before they reach production.

A file has an `indexName`, the index `settings`, and an optional `synonyms` array. Each entry in `synonyms` is a group of words that match each other.

To update an index:

1. Edit the file in `index_configs/`.
1. Run the program with the file:

    ```bash
    ALGOLIA_APP_ID=your-app-id \
    ALGOLIA_API_KEY=your-api-key \
      go run . index index_configs/test_docs.json
    ```

1. Check search results against the test index. Then run the same command with `index_configs/prod_docs.json`.

`ALGOLIA_API_KEY` needs the `editSettings` permission on the index. The search-only key in `.env.production` can't change settings.

The program replaces the index settings it sets. It also replaces all of the synonyms in the index with the ones in the file.

## Crawler configs

There are two crawlers. The `prod_docs` crawler runs every day and fills the `prod_docs` index. The `test_docs` crawler runs on Sundays and fills the `test_docs` index.

Each crawler has two files in `crawler_configs/`:

- `<name>.json`: The crawler configuration in JSON. Each action names its record extractor in `recordExtractorFile`.
- `<name>.js`: The record extractor. This JavaScript function receives each crawled page and returns its search records.

The program reads the JSON, puts the record extractor source in its place, and sends the result to the [Crawler API](https://www.algolia.com/doc/rest-api/crawler/patch-config).

To update a crawler:

1. Edit the `test_docs` files. To check a record extractor change, paste the function into the crawler editor in the Algolia dashboard and use its URL tester. Don't save it there.
1. Run the program with the JSON file, using the `test_docs` crawler ID:

    ```bash
    ALGOLIA_APP_ID=your-app-id \
    ALGOLIA_CRAWLER_ID=your-crawler-id \
    ALGOLIA_CRAWLER_USER_ID=your-crawler-user-id \
    ALGOLIA_CRAWLER_API_KEY=your-crawler-api-key \
      go run . crawler crawler_configs/test_docs.json
    ```

1. Start a crawl of the `test_docs` crawler from the Algolia dashboard. Its schedule only runs on Sundays.
1. Check search results against the `test_docs` index.
1. Copy the change into the `prod_docs` files. Run the same command with `crawler_configs/prod_docs.json` and the `prod_docs` crawler ID. The next daily crawl uses the new configuration.

The Crawler user ID and API key are on the [Crawler settings](https://dashboard.algolia.com/crawler/settings) page. They're separate from the Algolia search API keys. The crawler ID is the UUID in the crawler's dashboard URL.

### Keep credentials out of the configs

This directory is public. It's mirrored to the `buildkite/docs` repository.

The configs leave out `apiKey` and `appId`. The crawler uses `apiKey` to write records to the index. The Crawler API only updates the top-level keys it receives, so the crawler keeps the `apiKey` set in the dashboard. The program adds `appId` from `ALGOLIA_APP_ID`. It refuses to send a config that contains `apiKey`.

### Copy a change made in the dashboard

The dashboard editor shows the configuration as `new Crawler({...})`. When you change the configuration there, copy the change into these files so the next run doesn't undo it:

- Copy configuration changes into the JSON file. Leave out `apiKey` and `appId`.
- Copy the body of `recordExtractor` into the `.js` file.

Every update creates a new configuration version. To roll back, restore an earlier version in the dashboard, then copy it into these files.
