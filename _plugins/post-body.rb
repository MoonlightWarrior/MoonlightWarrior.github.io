# frozen_string_literal: true

require "cgi"
require "nokogiri"

# Turns the converted Markdown of a post into the markup the design works with. Only markup changes here, never a word.
#
#   headings      # in a post becomes h2 and so on, because the title is the h1; page.contents lists them
#   slideshows    .slideshow-container with .mySlides and .text, as the older posts write them, becomes a strip of figures
#   images        width, height and lazy loading; a photo that stands alone becomes a figure
#   code          one block with counted lines: the numbers are drawn by css, so they are never copied
#   math          $...$ passes Markdown untouched (Markdown would read _ and * in a formula as emphasis); page.has_math says whether KaTeX is needed
#   search        page.plain holds the text, one paragraph per line, for search.json
class PostBody
  LEFTOVER = /mySlides|slideshow|slideIndex|nav-btn|gpa-/.freeze # inline style and script of the old slideshow: the theme does that job
  TOKEN = /formula(\d+)x/.freeze
  BLOCKS = "p, li, h2, h3, h4, h5, td, th, figcaption, pre"
  FORMULA = /\$([^$]+)\$|\\\((.+?)\\\)|\\\[(.+?)\\\]/.freeze # a hit of the search shows the plain text, so n \geq 8 is kept there as n ≥ 8
  SIGNS = { "ge" => "≥", "geq" => "≥", "le" => "≤", "leq" => "≤", "ne" => "≠", "neq" => "≠", "times" => "×", "cdot" => "·", "to" => "→", "in" => "∈", "infty" => "∞", "ldots" => "…", "dots" => "…" }.freeze

  def initialize(post)
    @post = post
    @site = post.site
    @post.data["has_math"] = !formulas.empty? || post.content.match?(/\\\(|\\\[/)
    @doc = Nokogiri::HTML5.fragment(post.content.gsub(TOKEN) { CGI.escapeHTML(formulas[$1.to_i]) })
  end

  # Before Markdown: every $...$ outside code gives way to a word that Markdown leaves alone. \_ and \* were written for Markdown's sake.
  # $$...$$ is known to kramdown and stays.
  def self.set_formulas_aside(post)
    kept = post.data["formulas"] = []
    post.content = post.content.gsub(/(```.*?```|~~~~*.*?~~~~*|`[^`\n]+`|\$\$.*?\$\$)|(?<!\\)\$(?:[^$\n]|\n(?!\s*\n))+?\$/m) do |found|
      next found if $1

      kept << found.gsub(/\\([_*])/, '\1')
      "formula#{kept.size - 1}x"
    end
  end

  def run
    @doc.css("style, script").each { |node| node.remove if node.content.match?(LEFTOVER) }
    @doc.xpath(".//comment()").each(&:remove)
    headings
    slideshows
    images
    code
    @doc.css("table").each { |table| table.wrap('<div class="table" tabindex="0"></div>') }
    @post.data["plain"] = plain
    @post.content = @doc.to_html
  end

  private

  def formulas = @post.data["formulas"] || []

  def headings
    found = @doc.css("h1, h2, h3, h4, h5, h6")
    return if found.empty?

    top = found.map { |h| h.name[1].to_i }.min
    @post.data["contents"] = found.each_with_index.filter_map do |h, i|
      level = [h.name[1].to_i - top + 2, 6].min
      h.name = "h#{level}"
      h["id"] = h["id"].to_s.gsub(TOKEN) { formulas[$1.to_i].downcase.gsub(/[^a-z0-9]+/, "") }
      h["id"] = "part-#{i + 1}" if h["id"].empty? # a heading such as "??" gets no name from kramdown
      { "id" => h["id"], "level" => level, "text" => h.text.strip } if level <= 4
    end
  end

  def slideshows
    @doc.css(".slideshow-container").each do |old|
      slides = old.css(".mySlides").map { |slide| figure(slide) }
      strip = %(<section class="slides" aria-roledescription="슬라이드" aria-label="사진 #{slides.size}장"><div class="strip">#{slides.join}</div></section>)
      old.replace(strip)
    end
    @doc.css(".mySlides").each { |slide| slide.replace(figure(slide)) }
  end

  def figure(slide)
    image = slide.at_css("img")
    image.delete("style")
    caption = slide.at_css(".text")&.inner_html&.strip
    "<figure><div class=\"frame\">#{image.to_html}</div>#{"<figcaption>#{caption}</figcaption>" unless caption.to_s.empty?}</figure>"
  end

  def images
    @doc.css("p").each do |p|
      next unless p.element_children.map(&:name) == ["img"] && p.text.strip.empty?

      p.replace("<figure><div class=\"frame\">#{p.at_css("img").to_html}</div></figure>")
    end
    @doc.css("img").each do |img|
      img["loading"] = "lazy"
      img["decoding"] = "async"
      img["alt"] ||= ""
      next unless img["src"].to_s.start_with?("/")

      size = SiteFiles.size(@site, img["src"])
      Jekyll.logger.warn "Missing image:", "#{img["src"]} in #{@post.relative_path}" unless size
      next unless size

      img["width"], img["height"] = size.map(&:to_s)
      img["style"] = "--w:#{size[0]};--h:#{size[1]}" # with these the css knows the final size before the picture is there
    end
    @doc.css("figure").each { |f| f["class"] = "plate" } if @post.data["drawings"]
  end

  def code
    @doc.css("div.highlighter-rouge").each do |old|
      inner = old.at_css("code") or next
      language = old["class"][/language-(\S+)/, 1]
      lines = inner.inner_html.delete_suffix("\n").split("\n", -1)
      while lines.size > 1 && lines.last.gsub(/<[^>]+>/, "").strip.empty? # the last line break may stand inside a tag: that is not one more line
        closing = lines.pop.strip
        lines[-1] += closing
      end
      written = inner.text.split("\n").reject { |line| line.strip.empty? }
      shared = written.map { |line| line[/\A */].size }.min.to_i # an indent that all lines share belongs to the page, not to the program
      lines.map! { |line| line.sub(/\A((?:<[^>]+>)*) {#{shared}}/, '\1') } if shared.positive?
      body = lines.map { |line| "<span class=\"ln\"></span>#{line}" }.join("\n")
      label = [language, "코드"].compact.join(" ")
      old.replace("<div class=\"box\"><pre class=\"code\" tabindex=\"0\" role=\"region\" aria-label=\"#{label}\"><code>#{body}\n</code></pre></div>")
    end
  end

  def plain
    @doc.css(BLOCKS).filter_map do |node|
      next if node.ancestors.any? { |a| a.element? && a["class"].to_s.include?("gpa-chart") }

      own = node.dup
      own.css("ul, ol, p, pre, table").each(&:remove) if node.name == "li"
      line = own.text.gsub(/\s+/, " ").strip
      line = line.gsub(FORMULA) { $~.captures.compact.first.gsub(/\\([a-z]+)/) { SIGNS[$1] || $& }.strip } unless node.name == "pre"
      line unless line.empty?
    end.join("\n")
  end
end

Jekyll::Hooks.register :posts, :pre_render do |post|
  PostBody.set_formulas_aside(post)
end

Jekyll::Hooks.register :posts, :post_convert do |post|
  PostBody.new(post).run
end

# The photo of a post is also the picture of a shared link.
Jekyll::Hooks.register :posts, :pre_render do |post|
  file = post.data.dig("photo", "file") or next
  preview = "#{file.rpartition(".").first}-og.jpg"
  preview = file unless SiteFiles.size(post.site, preview)
  width, height = SiteFiles.size(post.site, preview)
  post.data["image"] = { "path" => preview, "width" => width, "height" => height, "alt" => post.data["photo"]["alt"] }
end
