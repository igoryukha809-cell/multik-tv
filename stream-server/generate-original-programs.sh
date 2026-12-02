#!/usr/bin/env bash
set -Eeuo pipefail

OUT_DIR="${1:-/tmp/multik-tv-originals}"
FONT="${2:-/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf}"
mkdir -p "$OUT_DIR"

if ! command -v espeak-ng >/dev/null 2>&1; then
  echo "ОШИБКА: espeak-ng не установлен; невозможно создать русскую озвучку." >&2
  exit 1
fi

make_show() {
  local slug="$1" title="$2" background="$3" accent="$4"
  local f1="$OUT_DIR/$slug-1.txt" f2="$OUT_DIR/$slug-2.txt" f3="$OUT_DIR/$slug-3.txt"
  local title_file="$OUT_DIR/$slug-title.txt"
  local a1="$OUT_DIR/$slug-1.wav" a2="$OUT_DIR/$slug-2.wav" a3="$OUT_DIR/$slug-3.wav"
  printf '%s\n' "$title" > "$title_file"
  case "$slug" in
    cosmos)
      printf 'Солнце — звезда. Оно находится в центре Солнечной системы.' > "$f1"
      printf 'Свет от Солнца до Земли идёт примерно 8 минут и 20 секунд.' > "$f2"
      printf 'Луна не светится сама: мы видим солнечный свет, который она отражает.' > "$f3"
      ;;
    nature)
      printf 'Растения используют солнечный свет, чтобы создавать себе питание.' > "$f1"
      printf 'Пчёлы и другие опылители помогают многим растениям образовывать плоды.' > "$f2"
      printf 'Бамбук — одна из самых быстрорастущих групп растений на Земле.' > "$f3"
      ;;
    ocean)
      printf 'Океан покрывает около 71 процента поверхности нашей планеты.' > "$f1"
      printf 'Синий кит — самое крупное из известных животных на Земле.' > "$f2"
      printf 'Самые глубокие места океана уходят вниз почти на 11 километров.' > "$f3"
      ;;
    water)
      printf 'Солнце нагревает воду, и часть её испаряется с поверхности водоёмов.' > "$f1"
      printf 'В атмосфере водяной пар охлаждается и образует маленькие капли облаков.' > "$f2"
      printf 'Осадки возвращают воду на землю, и круговорот начинается снова.' > "$f3"
      ;;
    insects)
      printf 'Бабочки проходят путь от яйца до гусеницы, куколки и взрослой особи.' > "$f1"
      printf 'У пчёл есть особый язык движений, помогающий показывать путь к цветам.' > "$f2"
      printf 'Насекомые — важная часть пищевых цепей и жизни многих экосистем.' > "$f3"
      ;;
    inventions)
      printf 'GPS определяет положение по сигналам нескольких навигационных спутников.' > "$f1"
      printf 'Светодиоды превращают электричество в свет с высокой эффективностью.' > "$f2"
      printf 'Телескопы помогают учёным изучать далёкие планеты, звёзды и галактики.' > "$f3"
      ;;
    quiz)
      printf 'Как называется ближайшая к Земле звезда?' > "$f1"
      printf 'Правильный ответ — Солнце. Оно дарит нашей планете свет и тепло.' > "$f2"
      printf 'А теперь вопрос: сколько планет вращается вокруг Солнца? Их восемь!' > "$f3"
      ;;
    history)
      printf 'Первые велосипеды появились более двухсот лет назад.' > "$f1"
      printf 'Телефон помог людям общаться на расстоянии без долгих поездок.' > "$f2"
      printf 'История изобретений — это множество идей, меняющих нашу жизнь.' > "$f3"
      ;;
  esac

  # Generate three separate Russian narration clips, one for each on-screen fact.
  espeak-ng -v ru -s 142 -a 165 -f "$f1" -w "$a1"
  espeak-ng -v ru -s 142 -a 165 -f "$f2" -w "$a2"
  espeak-ng -v ru -s 142 -a 165 -f "$f3" -w "$a3"

  ffmpeg -hide_banner -nostdin -loglevel error -y \
    -f lavfi -i "color=c=$background:s=1280x720:r=25:d=36" \
    -i "$a1" -i "$a2" -i "$a3" \
    -filter_complex "[1:a]aformat=sample_rates=44100:channel_layouts=stereo,adelay=0|0[v1];[2:a]aformat=sample_rates=44100:channel_layouts=stereo,adelay=12000|12000[v2];[3:a]aformat=sample_rates=44100:channel_layouts=stereo,adelay=24000|24000[v3];[v1][v2][v3]amix=inputs=3:duration=longest:normalize=0,apad[a]" \
    -vf "drawbox=x='60+35*sin(t*0.8)':y=35:w=1160:h=650:color=$accent@0.16:t=fill,drawbox=x='100+70*sin(t*1.1)':y=520:w=150:h=150:color=$accent@0.45:t=fill,drawbox=x='1000+55*cos(t*0.9)':y=90:w=90:h=90:color=white@0.22:t=fill,drawtext=fontfile=$FONT:textfile=$title_file:fontcolor=white:fontsize=58:x=(w-text_w)/2:y=105:shadowcolor=black@0.45:shadowx=3:shadowy=3,drawtext=fontfile=$FONT:textfile=$f1:fontcolor=white:fontsize=46:line_spacing=18:x=(w-text_w)/2:y=300:box=1:boxcolor=black@0.28:boxborderw=28:enable='between(t,0,12)',drawtext=fontfile=$FONT:textfile=$f2:fontcolor=white:fontsize=46:line_spacing=18:x=(w-text_w)/2:y=300:box=1:boxcolor=black@0.28:boxborderw=28:enable='between(t,12,24)',drawtext=fontfile=$FONT:textfile=$f3:fontcolor=white:fontsize=46:line_spacing=18:x=(w-text_w)/2:y=300:box=1:boxcolor=black@0.28:boxborderw=28:enable='between(t,24,36)',drawtext=fontfile=$FONT:text='МУЛЬТИК ТВ  •  УЗНАЁМ МИР ВМЕСТЕ':fontcolor=white@0.9:fontsize=22:x=(w-text_w)/2:y=650" \
    -map 0:v:0 -map "[a]" -t 36 -c:v libx264 -preset ultrafast -pix_fmt yuv420p -r 25 -g 50 \
    -c:a aac -b:a 96k -ar 44100 -ac 2 "$OUT_DIR/$slug.mp4"

  ffprobe -v error -show_entries stream=codec_type -of csv=p=0 "$OUT_DIR/$slug.mp4" | grep -q '^audio$'
}

make_show cosmos "КОСМОС РЯДОМ" "0x10234f" "0x62c8ff"
make_show nature "УДИВИТЕЛЬНАЯ ПРИРОДА" "0x124b3a" "0x9be564"
make_show ocean "МИР ОКЕАНОВ" "0x073b66" "0x53d8fb"
make_show water "ПУТЕШЕСТВИЕ КАПЛИ" "0x174a66" "0x71d7ff"
make_show insects "МИР НАСЕКОМЫХ" "0x3b4d20" "0xd6e86a"
make_show inventions "ИЗОБРЕТЕНИЯ ВОКРУГ НАС" "0x38245f" "0xffc86b"
make_show quiz "ВОПРОС ДНЯ" "0x56366f" "0xffd56a"
make_show history "ИСТОРИИ ИЗОБРЕТЕНИЙ" "0x214c66" "0x69d5cb"

echo "Созданы 8 авторских выпуска с русской озвучкой: Космос рядом, Удивительная природа, Мир океанов, Путешествие капли, Мир насекомых, Изобретения вокруг нас, Вопрос дня, Истории изобретений."
