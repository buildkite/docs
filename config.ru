# This file is used by Rack-based servers to start the application.

require_relative 'config/environment'

# Page sources stay fixed for the release. Build the index before crawlers hit the shared footer.
Rails.application.config.x.docs.llm_text = LLMText.generate if Rails.env.production?

run Rails.application
