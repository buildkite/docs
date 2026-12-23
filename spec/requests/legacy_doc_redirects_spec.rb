require 'rails_helper'

RSpec.describe "Legacy documentation redirects" do
  it "temporarily redirects tutorials to the getting started guide" do
    get "/docs/tutorials"

    expect(response).to have_http_status(:found)
    expect(response).to redirect_to("/docs/pipelines/getting-started")
  end

  JSON.parse(Rails.root.join("scripts/release-checks/redirects.json").read).each do |source, destination|
    it "redirects #{source} straight to #{destination}" do
      get source

      expect(response).to have_http_status(:moved_permanently)
      expect(response).to redirect_to(destination)

      follow_redirect!
      expect(response).to have_http_status(:ok)
    end
  end

  it "keeps repeated and encoded query parameters on a legacy URL" do
    get "/docs/guides/artifacts?utm_source=a&tag=b%2Bc&tag=d"

    expect(response).to redirect_to("/docs/pipelines/configure/artifacts?utm_source=a&tag=b%2Bc&tag=d")
  end

  it "preserves the Markdown extension, query, and section when bypassing intermediate aliases" do
    get "/docs/guides/skipping-a-build.md?utm_source=a"

    expect(response).to have_http_status(:moved_permanently)
    expect(response).to redirect_to("/docs/pipelines/configure/skipping.md?utm_source=a#ignore-a-commit")

    follow_redirect!
    expect(response).to have_http_status(:ok)
    expect(response.media_type).to eq("text/markdown")
  end

  it "keeps an exact exception ahead of a legacy namespace redirect" do
    get "/docs/rest-api/analytics/flaky-tests.md"

    expect(response).to have_http_status(:moved_permanently)
    expect(response).to redirect_to("/docs/apis/rest-api/test-engine/tests.md#list-tests")
  end

  it "redirects paths under a moved namespace without dropping the path suffix" do
    get "/docs/rest-api/analytics/runs.md"

    expect(response).to have_http_status(:moved_permanently)
    expect(response).to redirect_to("/docs/apis/rest-api/test-engine/runs.md")
  end

  it "preserves the section on a renamed Markdown page" do
    get "/docs/builds/ignoring-a-commit.md"

    expect(response).to have_http_status(:moved_permanently)
    expect(response).to redirect_to("/docs/pipelines/configure/skipping.md#ignore-a-commit")
    follow_redirect!
    expect(response).to have_http_status(:ok)
  end

  it "returns a Markdown 404 directly for an unknown page under a moved namespace" do
    get "/docs/packages/non-existent-page.md"

    expect(response).to have_http_status(:not_found)
    expect(response.media_type).to eq("text/markdown")
    expect(response.location).to be_nil
  end

  it "keeps the intentional landing redirect for retired Agent v2 documentation" do
    get "/docs/agent/v2/upgrading-to-v2.md"

    expect(response).to have_http_status(:moved_permanently)
    expect(response).to redirect_to("/docs/agent.md")
  end

  it "redirects a Test Analytics alias past both previous Test Engine paths" do
    get "/docs/test-analytics/notifications/slack.md"

    expect(response).to have_http_status(:moved_permanently)
    expect(response).to redirect_to("/docs/pipelines/configure/tests/workflows/actions.md#send-slack-notification")
  end

  it "does not redirect unknown Test Analytics paths" do
    get "/docs/test-analytics/non-existent-page"
    expect(response).to have_http_status(:not_found)
  end

  it "redirects old bktec documentation paths straight to the bktest pages" do
    {
      "/docs/pipelines/speed-up-builds-with-bktec" => "/docs/pipelines/speed-up-builds-with-bktest",
      "/docs/pipelines/configure/tests/bktec/installing-and-using-the-client" => "/docs/pipelines/configure/tests/bktest/installing-and-using-bktest",
      "/docs/pipelines/configure/tests/bktec/manual-test-selection" => "/docs/pipelines/configure/tests/bktest/manual-test-selection",
      "/docs/test-engine/bktec/installing-and-using-the-client" => "/docs/pipelines/configure/tests/bktest/installing-and-using-bktest"
    }.each do |old_path, current_path|
      get old_path

      expect(response).to have_http_status(:moved_permanently)
      expect(response).to redirect_to(current_path)
      follow_redirect!
      expect(response).to have_http_status(:ok)
    end
  end
end
