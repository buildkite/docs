# Run with bin/rails runner. Wildcard routes need concrete examples in redirects.json.
paths = Rails.application.routes.routes.filter_map do |route|
  next unless route.verb.match?("GET") && route.app.respond_to?(:app)
  next unless route.app.app.is_a?(ActionDispatch::Routing::Redirect)

  path = route.path.spec.to_s.delete_suffix("(.:format)")
  path if path.start_with?("/docs/") && !path.match?(/[:*(]/)
end

abort "No legacy redirects found" if paths.empty?
puts paths.uniq.sort.to_json
