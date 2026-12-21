# frozen_string_literal: true

class Page::Renderer
  require "rouge/plugins/redcarpet"

  def self.render(text, options = {})
    new.render(text, options)
  end

  def render(text, options = {})
    html = markdown(options).render(Emoji.parse(text, sanitize: false))

    # It's like our own little HTML::Pipeline. These methods are easily
    # switchable to HTML::Pipeline steps in the future, if we so wish.
    doc = Nokogiri::HTML.fragment(html)
    doc = add_custom_classes(doc)
    doc = add_automatic_ids_to_headings(doc)
    doc = add_heading_anchor_links(doc)
    doc = fix_curl_highlighting(doc)
    doc = remove_syntax_error_highlighting(doc)
    doc = add_code_filenames(doc)
    doc = add_callout(doc)
    doc = decorate_external_links(doc)
    doc = add_row_headers(doc)
    doc = init_responsive_tables(doc)
    doc = wrap_sections(doc)
    doc = make_ids_unique(doc)
    doc.to_html.html_safe
  end

  private

  def markdown(options)
    Redcarpet::Markdown.new(HTMLWithSyntaxHighlighting.new(options), autolink: true,
                                                                     space_after_headers: true,
                                                                     fenced_code_blocks: true,
                                                                     tables: true,
                                                                     no_intra_emphasis: true)
  end

  class HTMLWithSyntaxHighlighting < Redcarpet::Render::HTML
    include Rouge::Plugins::Redcarpet

    def initialize(options = {})
      @options = options
      super()
    end

    def image(link, title, alt)
      url = Camo::UrlBuilder.build(link) unless link.nil?

      %{<img src="#{CGI.escapeHTML(url || '')}" alt="#{CGI.escapeHTML(alt || '')}" class="#{@options[:img_classes]}"/>}
    end

    def codespan(code)
      %{<code>#{CGI.escapeHTML(code)}</code>}
    end

    # Rouge 5 stopped wrapping highlighted blocks in <div class="highlight">.
    # Restore it so the absolutely-positioned copy button keeps the positioning
    # context provided by .highlight { position: relative }.
    def block_code(code, language)
      %{<div class="highlight">#{super}</div>}
    end
  end

  def wrap_sections(doc)
    headers = doc.css('h2,h3')
    headers.each do |header|
      next_element = header.next_element
      # The heading keeps the ID; repeating it on the section would duplicate it.
      header.wrap(header['id'].present? ? "<section data-heading-id=\"#{header['id']}\"></section>" : "<section></section>")

      while !next_element.nil? && !next_element.name.match?(/h2|h3/)  do
        current_element = next_element
        next_element = next_element.next_element

        header.parent.add_child(current_element)
      end
    end

    doc
  end

  # Repeated callout titles and generated reference tables can reuse an ID on
  # one page. The first element keeps the ID, so existing links still work.
  # Later ones get their section's ID as a prefix, and their own links follow.
  def make_ids_unique(doc)
    seen = Set.new
    doc.css('[id]').each do |element|
      id = element['id']
      next if seen.add?(id)

      section_id = element.ancestors('section[data-heading-id]').first&.[]('data-heading-id')
      new_id = [section_id, id].compact.join('-')
      new_id = "#{new_id}-#{seen.size}" if seen.include?(new_id)
      seen << new_id
      element['id'] = new_id
      [element, *element.css("a[href='##{id}']")].each do |link|
        link['href'] = "##{new_id}" if link['href'] == "##{id}"
      end
    end

    doc
  end

  def add_automatic_ids_to_headings(doc)
    h2_ids = []
    h3s_with_manual_ids = []

    # h2 headers
    doc.search('./h2').each do |h2|
      if (id = h2['id']).blank?
        id = h2['id'] = h2.text.to_url
      end
      h2_ids << id
    end

    h3s_with_manual_ids = doc.search('h3[id]')

    h2_ids.each do |h2_id|
      # This matches all following h3s each time, but future h3s get overridden
      # each time so it works out to the be value of the previous one.
      doc.css("\##{h2_id} ~ h3").each do |h3|
        next if h3s_with_manual_ids.include?(h3)
        h3['id'] = h2_id + "-" + h3.text.to_url
      end
    end

    doc
  end

  def add_heading_anchor_links(doc)
    headings = doc.search('./h2', './h3')

    # Second, we make them all linkable and give them the right classes.
    headings.each do |node|
      node['class'] = 'Docs__heading'
      link = "<a class='Docs__heading__anchor' href='##{node['id']}'></a>"

      node.children.wrap(link)
    end

    doc
  end

  def fix_curl_highlighting(doc)
    doc.search('.//code').each do |node|
      next unless node.text.starts_with?('curl ')

      node.replace(node.to_html.gsub(/\{.*?\}/mi) {|uri_template|
        %(<span class="o">) + uri_template + %(</span>)
      })
    end

    doc
  end

  def remove_syntax_error_highlighting(doc)
    # Remove all error highlighting spans from code blocks
    # Rouge's syntax highlighters often incorrectly mark valid syntax as errors
    doc.search('.//pre[contains(@class, "highlight")]').each do |pre|
      code_block = pre.at('code')
      next unless code_block

      # Replace error spans with plain text (unwrap the content)
      code_block.inner_html = code_block.inner_html.gsub(
        /<span class="err">(.+?)<\/span>/,
        '\1'
      )
    end

    doc
  end

  def add_code_filenames(doc)
    doc.search('./p').each do |node|
      next unless node.text.starts_with?('{: codeblock-file=')

      filename = node.content[/codeblock-file="(.*)"}/, 1]
      figure = "<figure class='highlight-figure'><figcaption>#{filename}</figcaption></figure>"

      node.previous_element.wrap(figure)
      node.remove
    end

    doc
  end

  def add_callout(doc)
    # Redcarpet merges callouts separated only by a blank line into one blockquote.
    doc.search('./blockquote').each do |node|
      node.element_children.drop(1).reverse_each do |child|
        next unless child.name == 'p' && Page::Renderers::Callout::CALLOUT_TYPE.key?(child.text.chr.to_sym)

        quote = doc.document.create_element('blockquote')
        child.xpath('. | following-sibling::node()').each { |sibling| quote.add_child(sibling) }
        node.add_next_sibling(quote)
      end
    end

    doc.search('./blockquote').each do |node|
      callout = node.children.compact_blank.join.chr.to_sym

      next unless Page::Renderers::Callout::CALLOUT_TYPE.key? callout

      Page::Renderers::Callout.new(node, callout).process
    end

    doc
  end

  def add_custom_classes(doc)
    doc.search('./p').each do |node|
      next unless node.text.starts_with?('{: class=')

      css_class = node.content[/class="(.*)"}/, 1]

      node.previous_element['class'] = css_class
      node.remove
    end

    doc
  end

  def decorate_external_links(doc)
    doc.css('a').each do |node|
      Page::Renderers::ExternalLink.new(node).process
    end

    doc
  end

  # Key and description tables have no header row, so their first column
  # names each row.
  def add_row_headers(doc)
    doc.css('table').each do |table|
      next if table.at_css('th')

      rows = table.xpath('./tr | ./tbody/tr')
      next if rows.empty? || rows.any? { |row| row.xpath('./td').size < 2 }

      rows.each do |row|
        cell = row.at_xpath('./td')
        cell.name = 'th'
        cell['scope'] = 'row'
      end
    end

    doc
  end

  def init_responsive_tables(doc)
    doc.css('table.responsive-table:not(.responsive-table--single-column-rows)').each do |table|
      # Remove any existing faux headers first
      table.css('.responsive-table__faux-th').remove
      
      thead_ths = table.css('thead th')

      unless thead_ths.empty?
        table.search('./tbody/tr').each do |tr|
          tr.search('./td').each_with_index do |td, i|
            faux_th = "<th aria-hidden class=\"responsive-table__faux-th\">#{thead_ths[i].children}</th>"

            td.add_previous_sibling(faux_th)
          end
        end
      end
    end

    doc
  end
end
