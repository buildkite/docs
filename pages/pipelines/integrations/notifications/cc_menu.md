# CCMenu and CCTray

Buildkite has support for the `cctray.xml` format, allowing you to feed your build status updates into desktop tools such as CCMenu, or to create build dashboards to show the status of your builds and branches.

## Feed URL

You can access your organization's `cc.xml` feed using the URL:

```
https://cc.buildkite.com/[organization-slug].xml?access_token=xxx
```

You'll need to <a href="<%= url_helpers.user_access_tokens_url %>" rel="nofollow">create an API access token</a> with scope `read_builds`.

<%= image "ccmenu.png", width: 481, height: 490, alt: "The CCMenu status menu showing the latest results for several pipelines" %>

## Filtering by pipeline

If you want to scope to a single pipeline, add the pipeline slug to the end of the URL:

```
https://cc.buildkite.com/[organization-slug]/[pipeline-slug].xml?access_token=xxx
```

For example, if your pipeline's URL is `https://buildkite.com/acme-co/my-proj`
then your feed URL would be
`https://cc.buildkite.com/acme-co/my-proj.xml?access_token=xxx`

## Filtering by branch

If you want to scope the builds to a particular branch, add `&branch=[branch-name]` to the end of the URL. This works for organization and pipeline feeds.

For example, the following URL will provide build status updates for only the `main` branch of a pipeline:

```
https://cc.buildkite.com/[organization-slug]/[pipeline-slug].xml?branch=main&access_token=xxx
```

## CCMenu for OS X

http://ccmenu.org/

## CCTray for Windows

[http://sourceforge.net/projects/ccnet/files/CruiseControl.NET](http://sourceforge.net/projects/ccnet/files/CruiseControl.NET%20Releases/CruiseControl.NET%201.8.5/)

## BuildNotify for Ubuntu

https://github.com/anaynayak/buildnotify

## BuildReactor Google Chrome extension

https://github.com/AdamNowotny/BuildReactor
