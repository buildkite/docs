# frozen_string_literal: true

class Page::Renderers::Callout
  require "rouge/plugins/redcarpet"

  CALLOUT_TYPE = {
    '📘': 'info',
    '🚧': 'troubleshooting',
    '🛠': 'wip'
  }.freeze

  attr_accessor :node, :callout

  def initialize(node, callout)
    @node = node
    @callout = callout
  end

  def process
    node.replace(template)
  end

  private

  def class_name
    CALLOUT_TYPE[callout]
  end

  def lines
    @lines ||= node.element_children.first.inner_html.split("\n").reject(&:empty?)
  end

  def title
    # Removing emoji from first line
    lines.first[1..-1]
  end

  # Each line of a paragraph becomes its own paragraph. Lists and code blocks keep their markup.
  def paragraphs
    node.element_children.flat_map do |child|
      next [child.to_html] unless child.name == 'p'

      child.inner_html.split("\n").reject(&:empty?).map { |line| "<p>#{line}</p>" }
    end.drop(1).join
  end

  def template
    @template = <<~HTML
      <section class='callout callout--#{class_name}'>
        #{title_template}
        #{paragraphs}
      </section>
    HTML
  end

  def title_template
    if title.empty?
      ""
    else
      "<p class='callout__title'>#{formatted_title}</p>"
    end
  end

  def url
    title.to_url
  end

  def formatted_title
    if url.present?
      anchor
    else
      title
    end
  end

  def anchor
    "<a class='callout__anchor' href='##{url}' id='#{url}'>#{title}</a>"
  end
end
