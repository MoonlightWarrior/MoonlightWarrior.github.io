# frozen_string_literal: true

require "digest"
require "fastimage"

# What templates need to know about files of the site.
#
#   {{ "/images/photos/fuji.webp" | image_width }}   1600, and image_height: 2133
#   {{ "/images/photos/fuji.webp" | image_srcset }}  /images/photos/fuji-400.webp 400w, ... : every file next to it that is called <name>-<width>
#   {{ "/images/photos/fuji.webp" | image_preview }} /images/photos/fuji-og.jpg when there is one, else the photo itself
#   {{ "/assets/css/base.css" | fresh }}             /assets/css/base.css?v=1a2b3c4d : the address changes when the file does, so no browser keeps an old one
module SiteFiles
  SIZES = {}
  DIGESTS = {}

  module_function

  def on_disk(site, address) = File.join(site.source, Addressable::URI.unencode(address.to_s))

  def size(site, address)
    file = on_disk(site, address)
    return unless File.file?(file)

    SIZES[[file, File.mtime(file)]] ||= FastImage.size(file)
  end

  def digest(site, address)
    file = on_disk(site, address)
    return unless File.file?(file)

    DIGESTS[[file, File.mtime(file)]] ||= Digest::MD5.file(file).hexdigest[0, 8]
  end
end

module FileFilters
  def image_width(address) = SiteFiles.size(@context.registers[:site], address)&.first
  def image_height(address) = SiteFiles.size(@context.registers[:site], address)&.last

  def image_srcset(address)
    site = @context.registers[:site]
    stem, dot, ext = address.rpartition(".")
    found = Dir.glob("#{SiteFiles.on_disk(site, stem)}-*#{dot}#{ext}").filter_map do |file|
      width = file[/-(\d+)\.\w+\z/, 1] or next
      [width.to_i, "#{stem}-#{width}.#{ext}"]
    end
    full = image_width(address)
    found << [full, address] if full
    found.sort.map { |width, file| "#{file} #{width}w" }.join(", ")
  end

  def image_preview(address)
    preview = "#{address.rpartition(".").first}-og.jpg"
    File.file?(SiteFiles.on_disk(@context.registers[:site], preview)) ? preview : address
  end

  def fresh(address)
    digest = SiteFiles.digest(@context.registers[:site], address) or raise "no such file: #{address}"
    "#{address}?v=#{digest}"
  end
end

Liquid::Template.register_filter(FileFilters)
