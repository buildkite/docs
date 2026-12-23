# frozen_string_literal: true

class LLMTextController < ApplicationController
  def index
    content = Rails.application.config.x.docs.llm_text || LLMText.generate

    render plain: content, content_type: "text/plain"
  end
end
