#!/usr/bin/env python3
"""Read-only AI review of a short public HLS sample; writes a compact public report."""
import base64, json, os, subprocess, sys, tempfile, urllib.request
from datetime import datetime, timezone
from pathlib import Path

URL=os.environ.get("STREAM_URL","https://multik-tv-test-stream-yltl.onrender.com/live/multiktv.m3u8")
API=os.environ.get("OPENAI_API_KEY","").strip()
VISION_MODEL=os.environ.get("OPENAI_VISION_MODEL","gpt-5.5")
TRANSCRIBE_MODEL=os.environ.get("OPENAI_TRANSCRIBE_MODEL","gpt-4o-mini-transcribe")
SECONDS=max(8,min(30,int(os.environ.get("AI_SAMPLE_SECONDS","20"))))
REPORT=Path(os.environ.get("AI_REPORT_PATH","broadcast/ai-status.json"))

def ffmpeg(args):
    return subprocess.run(["ffmpeg","-hide_banner","-nostdin","-loglevel","error","-y","-i",URL,*args],capture_output=True,timeout=55)

def api_json(path,payload):
    req=urllib.request.Request("https://api.openai.com/v1/"+path,data=json.dumps(payload).encode(),headers={"Authorization":"Bearer "+API,"Content-Type":"application/json"})
    with urllib.request.urlopen(req,timeout=90) as r:return json.loads(r.read())

def transcribe(path):
    boundary="----BroadcastAIFormBoundary"
    chunks=[]
    def field(name,value,filename=None,ctype=None):
        head=f"--{boundary}\r\nContent-Disposition: form-data; name=\"{name}\""
        if filename:head+=f"; filename=\"{filename}\""
        head+="\r\n"
        if ctype:head+=f"Content-Type: {ctype}\r\n"
        chunks.extend([head.encode(),b"\r\n",value if isinstance(value,bytes) else value.encode(),b"\r\n"])
    field("model",TRANSCRIBE_MODEL)
    field("file",Path(path).read_bytes(),"sample.mp3","audio/mpeg")
    chunks.append(f"--{boundary}--\r\n".encode())
    req=urllib.request.Request("https://api.openai.com/v1/audio/transcriptions",data=b"".join(chunks),headers={"Authorization":"Bearer "+API,"Content-Type":"multipart/form-data; boundary="+boundary})
    with urllib.request.urlopen(req,timeout=90) as r:return json.loads(r.read()).get("text","")

def save(report):
    REPORT.parent.mkdir(parents=True,exist_ok=True)
    REPORT.write_text(json.dumps(report,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    print(json.dumps(report,ensure_ascii=False,indent=2))

def main():
    report={"checkedAt":datetime.now(timezone.utc).isoformat(),"status":"waiting_for_api_key" if not API else "starting","aiEnabled":bool(API),"readOnly":True,"sampleSeconds":SECONDS}
    if not API:
        report.update({"summary":"ИИ-анализ пока не включён: в GitHub Actions не настроен секрет OPENAI_API_KEY.","recommendations":["Подключить ключ OpenAI через защищённые настройки GitHub Actions Secrets."],"confidence":"none"})
        save(report);return 0
    with tempfile.TemporaryDirectory() as d:
        frame=os.path.join(d,"frame-%02d.jpg");audio=os.path.join(d,"audio.mp3")
        v=ffmpeg(["-t",str(SECONDS),"-vf","fps=1/8,scale=768:-1","-frames:v","2",frame])
        a=ffmpeg(["-t",str(SECONDS),"-vn","-ac","1","-ar","16000","-b:a","48k",audio])
        frames=sorted(os.path.join(d,n) for n in os.listdir(d) if n.startswith("frame-") and n.endswith(".jpg"))
        if v.returncode or not frames:raise RuntimeError("Не удалось извлечь кадры из HLS")
        images=["data:image/jpeg;base64,"+base64.b64encode(Path(p).read_bytes()).decode() for p in frames]
        transcript="";transcription_note=""
        if a.returncode==0 and os.path.exists(audio) and os.path.getsize(audio)>1000:
            try:transcript=transcribe(audio)
            except Exception as e:transcription_note="Расшифровка аудио недоступна: "+str(e)[:240]
        prompt=("Ты — осторожный технический аналитик публичного телевизионного эфира. Анализируй только признаки, которые реально видны/слышны в коротком фрагменте. Не называй людей и передачи по догадке. Не утверждай, что весь эфир исправен по короткому образцу. Верни только JSON-объект: summary (строка по-русски), visual_findings (массив строк), audio_findings (массив строк), possible_issues (массив строк), recommendations (массив безопасных диагностических советов), confidence (low/medium/high). Не предлагай автоматически останавливать эфир, удалять или заменять файлы, менять расписание или обходить авторские права. Расшифровка аудио: "+(transcript or "[не получена]"))
        content=[{"type":"input_text","text":prompt}]+[{"type":"input_image","image_url":im,"detail":"low"} for im in images]
        result=api_json("responses",{"model":VISION_MODEL,"store":False,"input":[{"role":"user","content":content}],"text":{"format":{"type":"json_object"}}})
        output=[]
        for item in result.get("output",[]):
            if item.get("type")=="message":output.extend(c.get("text","") for c in item.get("content",[]) if c.get("type")=="output_text")
        raw="\n".join(output).strip()
        try:analysis=json.loads(raw)
        except Exception:analysis={"summary":raw[:3000] or "ИИ не вернул разбор в ожидаемом формате.","visual_findings":[],"audio_findings":[],"possible_issues":["Не удалось разобрать структурированный ответ модели."],"recommendations":["Повторить диагностику и проверить журнал GitHub Actions."],"confidence":"low"}
        report.update({"status":"analyzed","aiEnabled":True,"model":VISION_MODEL,"transcriptionModel":TRANSCRIBE_MODEL,"framesAnalyzed":len(images),"transcript":transcript[:1500],"transcriptionNote":transcription_note,"analysis":analysis,"summary":str(analysis.get("summary",""))[:1200],"recommendations":analysis.get("recommendations",[])[:8],"confidence":analysis.get("confidence","low")})
    save(report)

if __name__=="__main__":
    try:main()
    except Exception as e:
        save({"checkedAt":datetime.now(timezone.utc).isoformat(),"status":"error","aiEnabled":bool(API),"readOnly":True,"summary":"ИИ-проверка завершилась ошибкой.","error":str(e)[:600],"recommendations":["Проверь журнал последнего запуска диагностики GitHub Actions."],"confidence":"none"})
        sys.exit(1)
