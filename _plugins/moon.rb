# frozen_string_literal: true

# The moon beside a date: its phase at 21:00 Korean time on that day, computed when the site is built.
# The series is the short form of Meeus, Astronomical Algorithms, ch. 47 (within about 0.1 degree); assets/js/moon.js holds the same for the browser.
#
#   {{ post.date | moon_glyph }}   the small drawing, with a title such as "2026년 7월 2일 밤의 달. 기우는 달, 밝은 면 94%"
#   {{ post.date | moon_phase }}   기우는 달, 밝은 면 94%
#   {{ post.date | moon_angle }}   207.6  (0 new, 90 first quarter, 180 full, 270 last quarter)
#   {{ post.date | korean_date }}  2026년 7월 2일
module Moon
  NAMES = %w[삭 초승달 상현달 차오르는\ 달 보름달 기우는\ 달 하현달 그믐달].freeze
  LIMITS = [7, 83, 97, 173, 187, 263, 277, 353].freeze

  module_function

  def sin(degrees) = Math.sin(degrees * Math::PI / 180)
  def cos(degrees) = Math.cos(degrees * Math::PI / 180)

  def elongation(time)
    t = (time.to_f / 86_400 + 2_440_587.5 - 2_451_545) / 36_525
    de = (297.8501921 + 445_267.1114034 * t) % 360
    ms = (357.5291092 + 35_999.0502909 * t) % 360
    mm = (134.9633964 + 477_198.8675055 * t) % 360
    f = (93.272095 + 483_202.0175233 * t) % 360
    moon = 218.3164477 + 481_267.88123421 * t +
           6.288774 * sin(mm) + 1.274027 * sin(2 * de - mm) + 0.658314 * sin(2 * de) + 0.213618 * sin(2 * mm) -
           0.185116 * sin(ms) - 0.114332 * sin(2 * f) + 0.058793 * sin(2 * de - 2 * mm) + 0.057066 * sin(2 * de - ms - mm) +
           0.053322 * sin(2 * de + mm) + 0.045758 * sin(2 * de - ms) - 0.040923 * sin(ms - mm) - 0.03472 * sin(de) - 0.030383 * sin(ms + mm)
    sun = 280.46646 + 36_000.76983 * t + 1.914602 * sin(ms) + 0.019993 * sin(2 * ms) - 0.00569
    (moon - sun) % 360
  end

  def illuminated(angle) = (1 - cos(angle)) / 2

  def name(angle) = NAMES[LIMITS.index { |limit| angle < limit } || 0]

  def phase(angle)
    percent = (illuminated(angle) * 100).round
    percent = [percent, 99].min unless name(angle) == "보름달"
    "#{name(angle)}, 밝은 면 #{percent}%"
  end

  # The lit part as an SVG path around 0,0: the outer limb (right while waxing, left while waning), then the half ellipse of the terminator.
  def path(angle, r)
    return "M0 #{-r}A#{r} #{r} 0 1 1 0 #{r}A#{r} #{r} 0 1 1 0 #{-r}Z" if illuminated(angle) > 0.9995

    c = cos(angle) * r
    a = format("%.3f", c.abs)
    waxing = angle <= 180
    inner = (c.positive? ^ waxing) ? 1 : 0
    "M0 #{-r}A#{r} #{r} 0 0 #{waxing ? 1 : 0} 0 #{r}A#{a} #{r} 0 0 #{inner} 0 #{-r}Z"
  end

  def night(date)
    date = Jekyll::Utils.parse_date(date.to_s) unless date.respond_to?(:year)
    Time.new(date.year, date.month, date.day, 21, 0, 0, "+09:00")
  end
end

module MoonFilters
  def moon_angle(date) = Moon.elongation(Moon.night(date)).round(1)
  def moon_phase(date) = Moon.phase(Moon.elongation(Moon.night(date)))
  def korean_date(date) = Moon.night(date).strftime("%Y년 %-m월 %-d일")

  def moon_glyph(date)
    angle = Moon.elongation(Moon.night(date))
    %(<svg class="moon" viewBox="-12 -12 24 24" role="img"><title>#{korean_date(date)} 밤의 달. #{Moon.phase(angle)}</title>) +
      %(<circle r="11.5"/><path d="#{Moon.path(angle, 10)}"/></svg>)
  end
end

Liquid::Template.register_filter(MoonFilters)
