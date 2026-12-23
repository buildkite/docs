require "rails_helper"

RSpec.describe Page::MarkdownExport do
  it "restores escaped shortcodes in code without changing prose or other escapes" do
    body = <<~'MARKDOWN'
      Keep \:rocket\: in prose. Copy `arn\:aws\:s3:::bucket` and ``\:rocket\:``.
      <code>\:hammer\: Tests</code>

      ```json
      {"Resource":"arn\:aws\:s3:::bucket/*"}
      ```

          echo "\:rocket\: \n"
    MARKDOWN

    markdown = described_class.format(body, "/docs/example")
    expect(markdown).to include('Keep \:rocket\: in prose. Copy `arn:aws:s3:::bucket` and ``:rocket:``.')
    expect(markdown).to include('<code>:hammer: Tests</code>')
    expect(JSON.parse(markdown[/```json\n(.*?)\n```/m, 1])).to eq("Resource" => "arn:aws:s3:::bucket/*")
    expect(markdown).to include('echo ":rocket: \n"')
  end

  it "makes generated image sources absolute without rewriting code examples" do
    image = '<img alt="Diagram" src="/docs/assets/diagram.png" />'
    markdown = described_class.format("#{image}\n`#{image}`", "/docs/example")

    expect(markdown).to eq(%(<img alt="Diagram" src="https://buildkite.com/docs/assets/diagram.png" />\n`#{image}`))
  end

  it "links to the Markdown homepage under the docs origin" do
    markdown = described_class.format("[Home](/docs#products)", "/docs/example")
    expect(markdown).to eq("[Home](https://buildkite.com/docs?format=md#products)")
  end

  it "converts irregular HTML rows without losing cells, links, or the adjacent callout" do
    body = <<~MARKDOWN
      <table>
        <tr><th>Name<th>Value

          <tr><td>First<td><code>a|b</code>
          <tr><td>Second<td><a class="test" href="/docs/agent"><strong>Read &amp; run</strong></a>
      </table>
      {: class="responsive-table"}

      > 🚧 Warning
      > Keep this marker.
    MARKDOWN

    markdown = described_class.format(body, "/docs/example")
    html = Nokogiri::HTML5.fragment(Commonmarker.to_html(markdown, options: { extension: { table: true } }))

    expect(html.css("table tr").map { |row| row.element_children.map(&:text) }).to eq([
      ["Name", "Value"], ["First", "a|b"], ["Second", "Read & run"]
    ])
    expect(html.at_css("td a")["href"]).to eq("https://buildkite.com/docs/agent.md")
    expect(markdown).to include("> 🚧 Warning\n> Keep this marker.")
    expect(markdown).not_to include("responsive-table")
  end

  it "keeps complex table semantics and does not convert a table in example code" do
    body = <<~MARKDOWN
      <table>
        <caption>Grouped values</caption>
        <tr><td colspan="2"><blockquote>⚠ Preserve this note.</blockquote></td></tr>
      </table>

      ```html
      <table><tr><th>Example</th></tr><tr><td>Literal</td></tr></table>
      {: class="example"}
      ```
      {: codeblock-file="example.html"}
    MARKDOWN

    markdown = described_class.format(body, "/docs/example")

    expect(markdown).to include(
      "<caption>Grouped values</caption>",
      '<td colspan="2"><blockquote>⚠ Preserve this note.</blockquote></td>',
      "<table><tr><th>Example</th></tr><tr><td>Literal</td></tr></table>\n{: class=\"example\"}",
      "File: `example.html`"
    )
    expect(markdown).not_to include("codeblock-file")
  end
end
