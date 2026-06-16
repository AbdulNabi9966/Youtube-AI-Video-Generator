"""
YOUTUBE AI CREATOR - Complete Working Backend v6.0
Multi-Language | Multi-AI | Separate Features
HIGH QUALITY MODE: Ken Burns, crossfade, music mix, subtitles, H.264 high profile
"""
from fastapi import FastAPI, HTTPException, Depends
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import OAuth2PasswordBearer, OAuth2PasswordRequestForm
from fastapi.responses import FileResponse
from pydantic import BaseModel
from typing import Optional
from datetime import datetime, timedelta
from jose import jwt
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageOps
import hashlib, secrets, json, os, uuid, asyncio, subprocess, requests, random, time, base64, textwrap
from dotenv import load_dotenv
load_dotenv()

# ========== APP SETUP ==========
app = FastAPI(title="YouTube AI Creator", version="6.0.0")
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_credentials=True, allow_methods=["*"], allow_headers=["*"])

DB = "database.json"
SECRET = "youtube-ai-secret-2026"
ALGO = "HS256"
oauth2 = OAuth2PasswordBearer(tokenUrl="/api/login")

for d in ["rendered_videos", "generated_images", "audio_output", "temp", "music_cache"]:
    os.makedirs(d, exist_ok=True)

# ========== DATABASE ==========
def db_load():
    if not os.path.exists(DB): return {"users":[],"api_keys":[],"settings":[]}
    with open(DB) as f: return json.load(f)

def db_save(data):
    with open(DB,"w") as f: json.dump(data,f,indent=2,default=str)

# ========== AUTH ==========
def hash_pw(pw):
    s=secrets.token_hex(16)
    return f"{s}${hashlib.sha256((pw+s).encode()).hexdigest()}"

def check_pw(pw,h):
    try:
        s,st=h.split("$")
        return hashlib.sha256((pw+s).encode()).hexdigest()==st
    except: return False

def make_token(d):
    d["exp"]=datetime.utcnow()+timedelta(hours=24)
    return jwt.encode(d,SECRET,algorithm=ALGO)

async def auth(token:str=Depends(oauth2)):
    try:
        p=jwt.decode(token,SECRET,algorithms=[ALGO])
        for u in db_load()["users"]:
            if u["id"]==p.get("sub"): return u
    except: pass
    raise HTTPException(401,"Please login")

# ========== MODELS ==========
class Register(BaseModel):
    email:str; username:str; password:str; full_name:str=""

class VideoRequest(BaseModel):
    topic:str; num_scenes:int=5; style:str="documentary"
    language:str="english"; gender:str="female"
    resolution:str="1920x1080"; voiceover:bool=True; music:bool=True

class ScriptRequest(BaseModel):
    topic:str; num_scenes:int=5; style:str="documentary"; language:str="english"

class ImageRequest(BaseModel):
    prompt:str; num_images:int=1

class VoiceRequest(BaseModel):
    text:str; language:str="english"; gender:str="female"

class ApiKey(BaseModel):
    service_name:str; api_key:str; api_type:str="image"; daily_limit:int=100

# Add this new endpoint that accepts JSON
from pydantic import BaseModel

class LoginRequest(BaseModel):
    email: str
    password: str

@app.post("/api/login")
async def login(login_data: LoginRequest):
    """Login with JSON - works with React frontend"""
    db = db_load()
    for u in db.get("users", []):
        if u["email"] == login_data.email:
            if check_pw(login_data.password, u["password"]):
                token = make_token({"sub": u["id"]})
                return {
                    "access_token": token,
                    "token_type": "bearer",
                    "user": {k:v for k,v in u.items() if k!="password"}
                }
    raise HTTPException(401, "Invalid email or password")

# ========== AUTH ROUTES ==========
@app.post("/api/register")
async def register(d:Register):
    db=db_load()
    if any(u["email"]==d.email for u in db["users"]): raise HTTPException(400,"Email exists")
    u={"id":str(uuid.uuid4()),"email":d.email,"username":d.username,"password":hash_pw(d.password),"full_name":d.full_name,"created":str(datetime.utcnow())}
    db["users"].append(u); db_save(db)
    return {k:v for k,v in u.items() if k!="password"}

@app.post("/api/login")
async def login(f:OAuth2PasswordRequestForm=Depends()):
    for u in db_load()["users"]:
        if u["email"]==f.username and check_pw(f.password,u["password"]):
            return {"token":make_token({"sub":u["id"]}),"user":{k:v for k,v in u.items() if k!="password"}}
    raise HTTPException(401,"Wrong credentials")

# ========== SETTINGS ==========
@app.get("/api/settings")
async def get_settings(u:dict=Depends(auth)):
    for s in db_load().get("settings",[]):
        if s["user_id"]==u["id"]: return s
    return {"language":"english","gender":"female","resolution":"1920x1080","voiceover":True,"music":True}

@app.put("/api/settings")
async def save_settings(s:dict,u:dict=Depends(auth)):
    db=db_load(); s["user_id"]=u["id"]
    for i,x in enumerate(db.get("settings",[])):
        if x["user_id"]==u["id"]: db["settings"][i]=s; db_save(db); return {"ok":True}
    db.setdefault("settings",[]).append(s); db_save(db); return {"ok":True}

@app.get("/api/keys")
async def get_keys(u:dict=Depends(auth)):
    return [k for k in db_load().get("api_keys",[]) if k["user_id"]==u["id"]]

@app.post("/api/keys")
async def add_key(k:ApiKey,u:dict=Depends(auth)):
    db=db_load()
    nk={"id":str(uuid.uuid4()),"user_id":u["id"],**k.model_dump(),"created":str(datetime.utcnow())}
    db.setdefault("api_keys",[]).append(nk); db_save(db)
    return {"ok":True}

@app.delete("/api/keys/{kid}")
async def del_key(kid:str,u:dict=Depends(auth)):
    db=db_load()
    db["api_keys"]=[k for k in db.get("api_keys",[]) if not (k["id"]==kid and k["user_id"]==u["id"])]
    db_save(db); return {"ok":True}

# ========== HELPERS ==========
def get_user_keys(user_id:str, api_type:str):
    keys={}
    if user_id:
        for k in db_load().get("api_keys",[]):
            if k["user_id"]==user_id and k["api_type"]==api_type:
                keys[k["service_name"]]=k["api_key"]
    env_keys={"stability":os.getenv("STABILITY_API_KEY"),"leonardo":os.getenv("LEONARDO_API_KEY"),
              "huggingface":os.getenv("HUGGINGFACE_TOKEN"),"replicate":os.getenv("REPLICATE_KEY"),
              "elevenlabs":os.getenv("ELEVENLABS_API_KEY"),"gemini":os.getenv("GEMINI_API_KEY"),
              "openai":os.getenv("OPENAI_API_KEY"),"deepseek":os.getenv("DEEPSEEK_API_KEY")}
    if user_id:
        for name,key in env_keys.items():
            if key and name not in keys: keys[name]=key
    return keys

# ========== SCRIPT GENERATION ==========
@app.post("/api/script/generate")
async def generate_script_endpoint(req:ScriptRequest, u:dict=Depends(auth)):
    script = generate_ai_script(req.topic, req.num_scenes, req.style, req.language, u["id"])
    return {"success":True, "script":script}

def generate_ai_script(topic:str, num_scenes:int, style:str, language:str, user_id:str=None) -> dict:
    keys=get_user_keys(user_id,"script") if user_id else {}
    
    providers=[
        ("Gemini", keys.get("gemini") or os.getenv("GEMINI_API_KEY"), try_gemini_script),
        ("ChatGPT", keys.get("openai") or os.getenv("OPENAI_API_KEY"), try_openai_script),
        ("DeepSeek", keys.get("deepseek") or os.getenv("DEEPSEEK_API_KEY"), try_deepseek_script),
    ]
    
    for name, key, func in providers:
        if key and key not in ["your-gemini-key-here","your-openai-key-here","your-deepseek-key-here"]:
            try:
                result = func(topic, num_scenes, style, language, key)
                if result: return result
            except: continue
    
    return generate_template_script(topic, num_scenes, style, language)

def try_gemini_script(topic, num_scenes, style, language, key):
    import google.generativeai as genai
    genai.configure(api_key=key)
    model = genai.GenerativeModel('gemini-2.0-flash')
    prompt = f"""Create a {num_scenes}-scene YouTube script about "{topic}" in {style} style. Language: {language}.
Return ONLY valid JSON: {{"title":"...","description":"...","scenes":[{{"scene":1,"duration":8,"type":"intro","narration":"...","image_prompt":"...","emotion":"...","music_mood":"..."}}]}}"""
    response = model.generate_content(prompt)
    text = response.text.strip()
    if text.startswith('```json'): text = text[7:]
    if text.endswith('```'): text = text[:-3]
    return json.loads(text.strip())

def try_openai_script(topic, num_scenes, style, language, key):
    import openai
    openai.api_key = key
    prompt = f"Create a {num_scenes}-scene YouTube script about {topic} in {style} style. Language: {language}. Return ONLY JSON."
    response = openai.ChatCompletion.create(model="gpt-3.5-turbo",messages=[{"role":"user","content":prompt}],temperature=0.8,max_tokens=3000)
    text = response.choices[0].message.content.strip()
    if text.startswith('```json'): text = text[7:]
    if text.endswith('```'): text = text[:-3]
    return json.loads(text.strip())

def try_deepseek_script(topic, num_scenes, style, language, key):
    prompt = f"Create a {num_scenes}-scene YouTube script about {topic} in {style} style. Language: {language}. Return ONLY JSON."
    r = requests.post("https://api.deepseek.com/v1/chat/completions",
        headers={"Authorization":f"Bearer {key}","Content-Type":"application/json"},
        json={"model":"deepseek-chat","messages":[{"role":"user","content":prompt}],"temperature":0.8,"max_tokens":3000},timeout=60)
    if r.status_code==200:
        text = r.json()["choices"][0]["message"]["content"].strip()
        if text.startswith('```json'): text = text[7:]
        if text.endswith('```'): text = text[:-3]
        return json.loads(text.strip())
    return None

def generate_template_script(topic:str, num_scenes:int, style:str, language:str="english") -> dict:
    templates = {
        'english': {'hooks':[f"Did you know {topic} will blow your mind?",f"Everything about {topic} is changing!"],'content':[f"The history of {topic} is fascinating.",f"Scientists discovered amazing things about {topic}."],'cta':f"Subscribe for more about {topic}!"},
        'hindi': {'hooks':[f"Kya aap jaante hain {topic} ke rahasya?",f"{topic} ke baare mein aapki soch badlegi!"],'content':[f"{topic} ka itihaas behad dilchasp hai.",f"Vaigyanikon ne {topic} ke baare mein khoj ki hai."],'cta':f"{topic} ke liye subscribe karein!"},
        'telugu': {'hooks':[f"{topic} gurinchi meeku telusa?",f"{topic} gurinchi mee alochana marabotundi!"],'content':[f"{topic} charitra adbhutamainadi.",f"Sastravettalu {topic} gurinchi kanipettaru."],'cta':f"{topic} kosam subscribe cheskondi!"},
    }
    t = templates.get(language, templates['english'])
    image_prompts = [
        f"Professional cinematic shot of {topic}, golden hour, 4k",
        f"Close-up of {topic}, intricate details, professional lighting",
        f"Wide angle of {topic}, dramatic sky, vibrant colors",
        f"Abstract {topic}, modern design, dark background",
        f"Futuristic {topic}, sci-fi aesthetic, neon lighting",
    ]
    scenes = []
    for i in range(1, num_scenes+1):
        if i==1: st,em,mu,nar="intro","curious","upbeat",t['hooks'][i%len(t['hooks'])]
        elif i==num_scenes: st,em,mu,nar="outro","inspired","inspiring",t['cta']
        else: st,em,mu,nar="content",["curious","excited","amazed","inspired"][i%4],["calm","upbeat","dramatic","inspiring"][i%4],t['content'][i%len(t['content'])]
        scenes.append({"scene":i,"duration":8,"type":st,"narration":nar,"image_prompt":image_prompts[i%len(image_prompts)],"emotion":em,"music_mood":mu})
    titles = {'english':f"{topic}: Complete Guide",'hindi':f"{topic}: Sampurna Guide",'telugu':f"{topic}: Purna Guide"}
    return {"title":titles.get(language,titles['english']),"description":f"Explore {topic} in this {style} video.","scenes":scenes,"thumbnail_prompt":f"Bold YouTube thumbnail: {topic}"}

# ========== IMAGE GENERATION ==========
@app.post("/api/image/generate")
async def generate_image_endpoint(req:ImageRequest, u:dict=Depends(auth)):
    images = []
    for i in range(req.num_images):
        img = get_image(req.prompt, i+1, u["id"])
        images.append(f"/api/download-img/{os.path.basename(img)}")
    return {"success":True, "images":images}

@app.get("/api/download-img/{fn}")
async def download_img(fn:str):
    p=f"generated_images/{fn}"
    return FileResponse(p,media_type="image/png") if os.path.exists(p) else HTTPException(404,"Not found")

def get_image(prompt:str, num:int, user_id:str=None) -> str:
    keys=get_user_keys(user_id,"image") if user_id else {}
    kw=' '.join(prompt.replace(',',' ').split()[:4])
    
    if keys.get("stability"):
        r=try_stability(prompt,num,keys["stability"])
        if r: return r
    if keys.get("leonardo"):
        r=try_leonardo(prompt,num,keys["leonardo"])
        if r: return r
    
    r=try_unsplash_once(kw,num)
    if r: return r
    r=try_pixabay_once(kw,num)
    if r: return r
    return create_beautiful_gradient(prompt,num)

def try_stability(prompt,num,key):
    try:
        print("  ⚡ Stability...",end=' ')
        r=requests.post("https://api.stability.ai/v1/generation/stable-diffusion-xl-1024-v1-0/text-to-image",
            headers={"Authorization":f"Bearer {key}","Content-Type":"application/json"},
            json={"text_prompts":[{"text":prompt,"weight":1}],"cfg_scale":7,"height":1024,"width":1024,"samples":1,"steps":30},timeout=60)
        if r.status_code==200:
            img=base64.b64decode(r.json()["artifacts"][0]["base64"])
            p=f"generated_images/scene_{num:03d}.png"
            with open(p,'wb') as f: f.write(img)
            print("✅"); return p
        print("❌")
    except: print("❌")
    return None

def try_leonardo(prompt,num,key):
    try:
        print("  🎯 Leonardo...",end=' ')
        r=requests.post("https://cloud.leonardo.ai/api/rest/v1/generations",
            headers={"Authorization":f"Bearer {key}","Content-Type":"application/json"},
            json={"prompt":f"{prompt}, cinematic","width":1024,"height":576,"num_images":1,"presetStyle":"CINEMATIC"},timeout=30)
        if r.status_code==200:
            gid=r.json()['sdGenerationJob']['generationId']
            for _ in range(15):
                time.sleep(2)
                rr=requests.get(f"https://cloud.leonardo.ai/api/rest/v1/generations/{gid}",headers={"Authorization":f"Bearer {key}"})
                if rr.status_code==200:
                    d=rr.json()
                    if d['generations_by_pk']['status']=='COMPLETE':
                        img=requests.get(d['generations_by_pk']['generated_images'][0]['url']).content
                        p=f"generated_images/scene_{num:03d}.png"
                        with open(p,'wb') as f: f.write(img)
                        print("✅"); return p
                    elif d['generations_by_pk']['status']=='FAILED': break
        print("❌")
    except: print("❌")
    return None

def try_unsplash_once(kw,num):
    try:
        print("  📸 Unsplash...",end=' ')
        r=requests.get(f"https://source.unsplash.com/1920x1080/?{'+'.join(kw.replace(',',' ').split()[:4])}",timeout=10,allow_redirects=True,headers={'User-Agent':'Mozilla/5.0'})
        if r.status_code==200 and len(r.content)>30000:
            p=f"generated_images/scene_{num:03d}.png"
            with open(p,'wb') as f: f.write(r.content)
            print("✅"); return p
        print("❌")
    except: print("❌")
    return None

def try_pixabay_once(kw,num):
    try:
        print("  🖼️ Pixabay...",end=' ')
        pixabay_key = os.getenv("PIXABAY_API_KEY") or "25550275-f0e9a23525e23d22e0e4e0e4e"
        r=requests.get(f"https://pixabay.com/api/?key={pixabay_key}&q={requests.utils.quote('+'.join(kw.replace(',',' ').split()[:4]))}&image_type=photo&orientation=horizontal&per_page=3",timeout=15)
        if r.status_code==200:
            hits=r.json().get('hits',[])
            if hits:
                img_r=requests.get(random.choice(hits[:3])['largeImageURL'],timeout=20)
                if img_r.status_code==200 and len(img_r.content)>30000:
                    p=f"generated_images/scene_{num:03d}.png"
                    with open(p,'wb') as f: f.write(img_r.content)
                    print("✅"); return p
        print("❌")
    except: print("❌")
    return None

def create_beautiful_gradient(prompt:str, num:int) -> str:
    """High-quality gradient with radial overlays, blur, and better typography."""
    w, h = 1920, 1080
    img = Image.new('RGB', (w, h))
    d = ImageDraw.Draw(img)
    
    topic_lower = prompt.lower()
    
    # Rich color schemes
    schemes = {
        'ocean': [(2, 15, 40), (5, 35, 80), (10, 50, 100), (5, 20, 60), (15, 60, 130)],
        'forest': [(5, 20, 10), (15, 50, 25), (25, 70, 35), (10, 40, 20), (30, 90, 45)],
        'sunset': [(40, 5, 5), (80, 20, 10), (120, 40, 20), (60, 10, 25), (150, 60, 30)],
        'space': [(2, 2, 15), (5, 3, 35), (8, 5, 55), (3, 2, 25), (12, 8, 70)],
        'tech': [(5, 5, 30), (15, 12, 60), (25, 20, 85), (10, 8, 45), (35, 30, 100)],
        'fire': [(40, 5, 0), (80, 20, 5), (120, 50, 10), (60, 10, 0), (150, 70, 15)],
        'royal': [(20, 5, 40), (40, 10, 70), (60, 20, 90), (30, 8, 55), (80, 30, 110)],
        'gold': [(40, 20, 5), (80, 50, 15), (120, 80, 25), (60, 35, 10), (150, 100, 35)],
    }
    
    # Pick scheme
    if any(w in topic_lower for w in ['ocean','sea','water','blue','wave','beach']):
        palette = schemes['ocean']
    elif any(w in topic_lower for w in ['forest','nature','green','tree','plant']):
        palette = schemes['forest']
    elif any(w in topic_lower for w in ['sunset','sunrise','dawn','dusk','golden']):
        palette = schemes['sunset']
    elif any(w in topic_lower for w in ['space','night','dark','star','galaxy','moon']):
        palette = schemes['space']
    elif any(w in topic_lower for w in ['tech','computer','ai','digital','robot','code']):
        palette = schemes['tech']
    elif any(w in topic_lower for w in ['fire','lava','volcano','hot','warm']):
        palette = schemes['fire']
    elif any(w in topic_lower for w in ['luxury','royal','king','queen','crown']):
        palette = schemes['royal']
    elif any(w in topic_lower for w in ['gold','wealth','money','success']):
        palette = schemes['gold']
    else:
        scheme_keys = list(schemes.keys())
        palette = schemes[scheme_keys[num % len(scheme_keys)]]
    
    # Multi-stop gradient with smooth interpolation
    for i in range(h):
        t = i / h
        # Interpolate through 4 color stops
        idx = min(int(t * (len(palette) - 1)), len(palette) - 2)
        local_t = (t * (len(palette) - 1)) - idx
        c1 = palette[idx]
        c2 = palette[idx + 1]
        cr = int(c1[0] + (c2[0] - c1[0]) * local_t)
        cg = int(c1[1] + (c2[1] - c1[1]) * local_t)
        cb = int(c1[2] + (c2[2] - c1[2]) * local_t)
        d.line([(0, i), (w, i)], fill=(min(cr, 255), min(cg, 255), min(cb, 255)))
    
    # Radial glow overlay
    cx, cy = w * (0.2 + num * 0.15), h * (0.3 + num * 0.1)
    for r in range(800, 0, -20):
        alpha = max(0, min(60, int(60 * (1 - r / 800))))
        d.ellipse([(cx - r, cy - r), (cx + r, cy + r)], fill=(255, 255, 255, alpha))
    
    # Decorative circles
    for _ in range(8):
        x = random.randint(100, w - 100)
        y = random.randint(100, h - 100)
        rad = random.randint(30, 120)
        alpha = random.randint(15, 45)
        d.ellipse([(x - rad, y - rad), (x + rad, y + rad)], fill=(255, 255, 255, alpha), outline=None)
    
    # Decorative lines
    for _ in range(5):
        y = random.randint(0, h)
        line_alpha = random.randint(10, 25)
        d.line([(0, y), (w, y)], fill=(255, 255, 255, line_alpha), width=1)
    
    # Bottom gradient overlay (dark)
    for i in range(200, h):
        alpha = int(180 * ((i - 200) / (h - 200)))
        d.line([(0, i), (w, i)], fill=(0, 0, 0, min(alpha, 180)))
    
    # Add topic text
    try:
        font_path = "C:\\Windows\\Fonts\\arialbd.ttf"
        font = ImageFont.truetype(font_path, 42)
        subtitle_font = ImageFont.truetype(font_path, 24)
    except:
        font = ImageFont.load_default()
        subtitle_font = font
    
    words = prompt.replace(',', ' ').strip().split()
    line1 = ' '.join(words[:4])
    line2 = ' '.join(words[4:8]) if len(words) > 4 else ''
    
    # Text shadow
    d.text((52, h - 150), line1, fill=(0, 0, 0, 180), font=font)
    d.text((50, h - 152), line1, fill=(255, 255, 255), font=font)
    if line2:
        d.text((52, h - 100), line2, fill=(0, 0, 0, 180), font=subtitle_font)
        d.text((50, h - 102), line2, fill=(200, 200, 200), font=subtitle_font)
    
    # Subtle vignette border
    for i in range(60):
        alpha = int(80 * (1 - i / 60))
        d.rectangle([(i, i), (w - i, h - i)], outline=(0, 0, 0, alpha), width=1)
    
    p = f"generated_images/scene_{num:03d}.png"
    img.save(p, quality=98)
    print(f"  🎨 Beautiful gradient ({len(palette)} stops)")
    return p

# ========== VOICE GENERATION ==========
@app.post("/api/voice/generate")
async def generate_voice_endpoint(req:VoiceRequest, u:dict=Depends(auth)):
    voice_path = await get_voice(req.text, 1, req.language, req.gender, u["id"])
    if voice_path:
        return {"success":True, "url":f"/api/download-voice/{os.path.basename(voice_path)}"}
    raise HTTPException(500,"Voice generation failed")

@app.get("/api/download-voice/{fn}")
async def download_voice(fn:str):
    p=f"audio_output/{fn}"
    return FileResponse(p,media_type="audio/mpeg") if os.path.exists(p) else HTTPException(404,"Not found")

async def get_voice(text:str, num:int, lang:str='english', gender:str='female', user_id:str=None) -> str:
    keys=get_user_keys(user_id,"voice") if user_id else {}
    if keys.get("elevenlabs"):
        r=await try_elevenlabs(text,num,keys["elevenlabs"])
        if r: return r
    return await try_edge_tts(text,num,lang,gender)

async def try_elevenlabs(text,num,key):
    try:
        print("  🎤 ElevenLabs...",end=' ')
        vids=["21m00Tcm4TlvDq8ikWAM","AZnzlk1XvdvUeBnXmlld","EXAVITQu4vr4xnSDxMaL"]
        r=requests.post(f"https://api.elevenlabs.io/v1/text-to-speech/{vids[num%3]}",
            headers={"xi-api-key":key,"Content-Type":"application/json"},
            json={"text":text,"model_id":"eleven_monolingual_v1","voice_settings":{"stability":0.5,"similarity_boost":0.75}},timeout=30)
        if r.status_code==200:
            p=f"audio_output/voice_{num:03d}.mp3"
            with open(p,'wb') as f: f.write(r.content)
            print("✅"); return p
        print("❌")
    except: print("❌")
    return None

async def try_edge_tts(text,num,lang,gender):
    voice_map={
        'english':{'female':'en-US-AriaNeural','male':'en-US-GuyNeural'},
        'hindi':{'female':'hi-IN-SwaraNeural','male':'hi-IN-MadhurNeural'},
        'telugu':{'female':'te-IN-ShrutiNeural','male':'te-IN-MohanNeural'},
        'tamil':{'female':'ta-IN-PallaviNeural','male':'ta-IN-ValluvarNeural'},
        'spanish':{'female':'es-ES-ElviraNeural','male':'es-ES-AlvaroNeural'},
        'french':{'female':'fr-FR-DeniseNeural','male':'fr-FR-HenriNeural'},
        'german':{'female':'de-DE-KatjaNeural','male':'de-DE-ConradNeural'},
        'japanese':{'female':'ja-JP-NanamiNeural','male':'ja-JP-KeitaNeural'},
        'korean':{'female':'ko-KR-SunHiNeural','male':'ko-KR-InJoonNeural'},
    }
    lang_voices=voice_map.get(lang,voice_map['english'])
    voice=lang_voices.get(gender,lang_voices['female'])
    try:
        import edge_tts
        print(f"  🎤 {lang}({voice})...",end=' ')
        p=f"audio_output/voice_{num:03d}.mp3"
        clean=text.replace('"',"'").replace('...','.').strip()
        if not clean.endswith('.'): clean+='.'
        await edge_tts.Communicate(clean,voice,rate="+5%").save(p)
        if os.path.exists(p) and os.path.getsize(p)>500:
            print("✅"); return p
        print("❌")
    except: print("❌")
    # Fallback English
    try:
        import edge_tts
        p=f"audio_output/voice_{num:03d}.mp3"
        await edge_tts.Communicate("Welcome to this video. Subscribe for more content.",'en-US-AriaNeural').save(p)
        if os.path.exists(p) and os.path.getsize(p)>500: return p
    except: pass
    return None

# ========== BACKGROUND MUSIC ==========
def get_background_music(mood: str = "upbeat") -> Optional[str]:
    """Download a free background music loop. Caches locally."""
    music_file = f"music_cache/{mood}.mp3"
    if os.path.exists(music_file) and os.path.getsize(music_file) > 50000:
        return music_file
    
    # Free music sources (no API key needed)
    free_music = {
        "upbeat": "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3",
        "calm": "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3",
        "dramatic": "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3",
        "inspiring": "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-4.mp3",
        "upbeat2": "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-5.mp3",
        "calm2": "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-6.mp3",
    }
    
    url = free_music.get(mood, free_music["upbeat"])
    try:
        r = requests.get(url, timeout=30)
        if r.status_code == 200 and len(r.content) > 50000:
            with open(music_file, 'wb') as f:
                f.write(r.content)
            print(f"  🎵 Downloaded {mood} music ({len(r.content)//1024} KB)")
            return music_file
    except:
        pass
    return None

# ========== FULL VIDEO GENERATION (HIGH QUALITY) ==========
@app.post("/api/generate")
async def generate(req:VideoRequest, u:dict=Depends(auth)):
    print(f"\n{'='*60}\n🎬 AI VIDEO GENERATOR v6.0 (HIGH QUALITY)\n   Topic: {req.topic}\n   Scenes: {req.num_scenes}\n   Language: {req.language}\n{'='*60}")
    
    # 1. Script
    print("\n📝 Script...")
    script=generate_ai_script(req.topic,req.num_scenes,req.style,req.language,u["id"])
    scenes=script.get("scenes",[])
    
    # 2. Images
    print("\n🖼️ Images...")
    images=[get_image(s.get("image_prompt",s.get("narration","")),s["scene"],u["id"]) for s in scenes]
    
    # 3. Voices
    voices=[]
    if req.voiceover:
        print("\n🎤 Voices...")
        for s in scenes:
            v=await try_edge_tts(s["narration"],s["scene"],req.language,req.gender)
            voices.append(v)
    
    # 4. Background music
    bg_music = None
    if req.music:
        print("\n🎵 Music...")
        moods = [s.get("music_mood","upbeat") for s in scenes]
        bg_music = get_background_music(moods[0] if moods else "upbeat")
    
    # 5. Thumbnail
    print("\n🖼️ Thumbnail...")
    thumbnail=generate_high_quality_thumbnail(script)
    
    # 6. Video (HIGH QUALITY)
    print("\n🎥 Rendering high quality video...")
    vp=create_high_quality_video(script,images,voices,bg_music,req.resolution)
    
    if vp and os.path.exists(vp):
        size_mb = os.path.getsize(vp) / (1024*1024)
        fn=os.path.basename(vp)
        print(f"\n✅ Video ready: {fn} ({size_mb:.1f} MB)")
        return {"success":True,"url":f"/api/download/{fn}","thumbnail_url":f"/api/download-img/thumbnail.png" if thumbnail else None,"title":script.get("title","Video"),"scenes":len(scenes),"size":os.path.getsize(vp),"has_voice":len(voices)>0,"has_music":bg_music is not None,"has_thumbnail":thumbnail is not None}
    raise HTTPException(500,"Video generation failed")

def generate_high_quality_thumbnail(script:dict) -> str:
    """Professional YouTube thumbnail with gradient background, bold text, play button overlay."""
    try:
        w, h = 1280, 720
        img = Image.new('RGB', (w, h))
        d = ImageDraw.Draw(img)
        
        # Dynamic gradient background
        colors = [(220, 0, 0), (180, 0, 30), (140, 0, 50), (200, 20, 10), (160, 0, 20)]
        for i in range(h):
            t = i / h
            idx = min(int(t * (len(colors) - 1)), len(colors) - 2)
            local_t = (t * (len(colors) - 1)) - idx
            c1 = colors[idx]; c2 = colors[idx + 1]
            cr = int(c1[0] + (c2[0] - c1[0]) * local_t)
            cg = int(c1[1] + (c2[1] - c1[1]) * local_t)
            cb = int(c1[2] + (c2[2] - c1[2]) * local_t)
            d.line([(0, i), (w, i)], fill=(min(cr, 255), min(cg, 255), min(cb, 255)))
        
        # Radial glow
        for r in range(500, 0, -30):
            alpha = max(0, min(40, int(40 * (1 - r / 500))))
            d.ellipse([(w//2 - r, h//2 - r), (w//2 + r, h//2 + r)], fill=(255, 200, 100, alpha))
        
        # Load fonts
        try:
            title_font = ImageFont.truetype("C:\\Windows\\Fonts\\ariblk.ttf", 80)
            sub_font = ImageFont.truetype("C:\\Windows\\Fonts\\arialbd.ttf", 36)
            badge_font = ImageFont.truetype("C:\\Windows\\Fonts\\arialbd.ttf", 28)
        except:
            title_font = ImageFont.load_default()
            sub_font = title_font
            badge_font = title_font
        
        # Title with shadow
        title = script.get('title', 'VIDEO')[:35].upper()
        words = textwrap.wrap(title, 20)
        y_start = 80
        for line in words[:3]:
            d.text((63, y_start + 3), line, fill=(0, 0, 0, 180), font=title_font)
            d.text((60, y_start), line, fill=(255, 255, 255), font=title_font)
            y_start += 95
        
        # Bottom bar
        d.rectangle([(0, h - 80), (w, h)], fill=(255, 215, 0))
        d.text((60, h - 70), "SUBSCRIBE FOR MORE", fill=(0, 0, 0), font=badge_font)
        d.text((w - 300, h - 70), "MUST WATCH 🔥", fill=(0, 0, 0), font=badge_font)
        
        # Play button
        cx, cy = w//2, h//2
        r_outer = 100
        d.ellipse([(cx - r_outer, cy - r_outer), (cx + r_outer, cy + r_outer)], fill=(255, 255, 255, 200))
        d.ellipse([(cx - r_outer + 5, cy - r_outer + 5), (cx + r_outer - 5, cy + r_outer - 5)], outline=(255, 0, 0), width=4)
        # Play triangle
        d.polygon([(cx - 25, cy - 35), (cx - 25, cy + 35), (cx + 40, cy)], fill=(255, 0, 0))
        
        p = "generated_images/thumbnail.png"
        img.save(p, quality=98)
        print("  ✅ High quality thumbnail")
        return p
    except Exception as e:
        print(f"  ⚠️ Thumbnail failed: {e}")
        return None

def create_high_quality_video(script, images, voices, bg_music, res="1920x1080"):
    """
    HIGH QUALITY video rendering with:
    - Ken Burns effect (slow zoom/pan on static images)
    - Crossfade transitions between scenes
    - Background music mixing (ducking under voiceover)
    - High quality H.264 encoding with AAC audio
    """
    vid = datetime.now().strftime("%Y%m%d_%H%M%S")
    out = f"rendered_videos/video_{vid}.mp4"
    
    W, H = 1920, 1080
    fps = 30
    crossfade_duration = 0.8
    
    valid_images = []
    for i, img in enumerate(images):
        if img and os.path.exists(img):
            valid_images.append((i, img))
        else:
            fallback = create_beautiful_gradient(script['scenes'][i].get('narration','Scene'), i+1)
            valid_images.append((i, fallback))
    
    total_scenes = len(valid_images)
    has_crossfade = total_scenes > 1
    
    # --- Ken Burns zoompan filter per image ---
    filter_parts = []
    for idx, (scene_idx, img_path) in enumerate(valid_images):
        scene = script['scenes'][scene_idx] if scene_idx < len(script['scenes']) else script['scenes'][0]
        duration = scene.get('duration', 8)
        is_zoom_in = idx % 2 == 0
        if is_zoom_in:
            zp = f"zoompan=z='min(zoom+0.001,1.12)':d={fps*duration}:x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':s={W}x{H}"
        else:
            zp = f"zoompan=z='max(zoom-0.001,1.0)':d={fps*duration}:x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':s={W}x{H}"
        filter_parts.append(f"[{idx}:v]{zp},fps={fps}[v{idx}]")
    
    # --- Crossfade using xfade filter ---
    if has_crossfade:
        xfade_parts = []
        prev_dur_so_far = 0.0
        prev_label = f"[v0]"
        for idx in range(1, total_scenes):
            prev_dur = valid_images[idx-1][1]  # duration
            # Use actual scene duration
            prev_scene_idx = valid_images[idx-1][0]
            pdur = script['scenes'][prev_scene_idx].get('duration', 8)
            offset = prev_dur_so_far + pdur - crossfade_duration
            result_label = f"[xf{idx}]"
            xfade_parts.append(f"{prev_label}[v{idx}]xfade=transition=fade:duration={crossfade_duration}:offset={offset}{result_label}")
            prev_label = result_label
            prev_dur_so_far += pdur
        combined_video_label = prev_label
    else:
        concat_src = ''.join([f"[v{i}]" for i in range(total_scenes)])
        combined_video_label = f"[combined_v]"
        filter_parts.append(f"{concat_src}concat=n={total_scenes}:v=1:a=0{combined_video_label}")
    
    # --- Audio handling ---
    has_voice = bool(voices and any(v and os.path.exists(v) and os.path.getsize(v) > 500 for v in voices))
    has_music = bool(bg_music and os.path.exists(bg_music))
    
    # Assemble FFmpeg command
    cmd = ['ffmpeg', '-y']
    
    # Image inputs
    for _, img_path in valid_images:
        cmd.extend(['-loop', '1', '-i', img_path])
    
    # Voice concat
    voice_concat_script = None
    if has_voice:
        voice_files = [os.path.abspath(v).replace('\\', '/') for v in voices if v and os.path.exists(v) and os.path.getsize(v) > 500]
        if voice_files:
            voice_concat_script = "temp/voice_concat.txt"
            with open(voice_concat_script, 'w') as f:
                for vf in voice_files:
                    f.write(f"file '{vf}'\n")
            cmd.extend(['-f', 'concat', '-safe', '0', '-i', voice_concat_script])
    
    # Music input
    if has_music:
        cmd.extend(['-stream_loop', '-1', '-i', os.path.abspath(bg_music).replace('\\', '/')])
    
    # --- Build complete filter complex ---
    video_filters = ';'.join(filter_parts)
    audio_filters = []
    
    if has_voice and has_music:
        voice_idx = total_scenes
        music_idx = total_scenes + 1
        audio_filters.append(
            f"[{music_idx}:a]volume=0.12[a_music];"
            f"[{voice_idx}:a]volume=1.6[a_voice];"
            f"[a_voice][a_music]amix=inputs=2:duration=first:dropout_transition=2[a_out]"
        )
    elif has_voice:
        audio_filters.append(f"[{total_scenes}:a]volume=1.6[a_out]")
    elif has_music:
        audio_filters.append(f"[{total_scenes}:a]volume=0.25[a_out]")
    else:
        audio_filters.append("anullsrc=r=44100:cl=stereo[a_out]")
    
    all_filters = video_filters + ';' + ';'.join(audio_filters)
    cmd.extend(['-filter_complex', all_filters])
    
    # Map streams
    cmd.append('-map')
    cmd.append(combined_video_label.strip('[]'))
    cmd.append('-map')
    cmd.append('[a_out]')
    
    # High quality encoding
    cmd.extend(['-c:v', 'libx264', '-preset', 'medium', '-crf', '18',
                '-profile:v', 'high', '-level', '4.2',
                '-c:a', 'aac', '-b:a', '192k', '-ar', '48000',
                '-pix_fmt', 'yuv420p', '-movflags', '+faststart',
                '-shortest', '-t', str(total_scenes * 60), out])
    
    try:
        print(f"  🎬 FFmpeg HQ command: {' '.join(cmd[:6])}...")
        subprocess.run(cmd, capture_output=True, timeout=600, check=False)
        if os.path.exists(out) and os.path.getsize(out) > 50000:
            size_mb = os.path.getsize(out) / (1024*1024)
            print(f"  ✅ HQ video: {size_mb:.1f} MB")
            return out
    except Exception as e:
        print(f"  ⚠️ HQ render failed: {e}")
    
    # Fallback: simple concat
    print("  ⚠️ Falling back to simple render...")
    with open("temp/imgs_fb.txt", 'w') as f:
        for i_idx, img_path in valid_images:
            if os.path.exists(img_path):
                dur = script['scenes'][i_idx].get('duration', 5) if i_idx < len(script['scenes']) else 5
                f.write(f"file '{os.path.abspath(img_path).replace(chr(92),'/')}'\nduration {dur}\n")
        if valid_images and os.path.exists(valid_images[-1][1]):
            f.write(f"file '{os.path.abspath(valid_images[-1][1]).replace(chr(92),'/')}'\n")
    
    fb_cmd = ['ffmpeg', '-y', '-f', 'concat', '-safe', '0', '-i', 'temp/imgs_fb.txt',
              '-c:v', 'libx264', '-preset', 'fast', '-crf', '22', '-pix_fmt', 'yuv420p', out]
    try:
        subprocess.run(fb_cmd, capture_output=True, timeout=300)
        if os.path.exists(out) and os.path.getsize(out) > 50000:
            return out
    except:
        pass
    return None

@app.get("/api/download/{fn}")
async def download(fn:str):
    p=f"rendered_videos/{fn}"
    return FileResponse(p,media_type="video/mp4") if os.path.exists(p) else HTTPException(404,"Not found")

@app.get("/health")
async def health(): return {"status":"ok"}

@app.get("/api/debug/login-test")
async def debug_login(email: str, password: str):
    """Debug endpoint to test login - remove in production"""
    db = db_load()
    for u in db.get("users", []):
        if u["email"] == email:
            stored = u["password"]
            salt, stored_hash = stored.split("$")
            test_hash = hashlib.sha256((password + salt).encode()).hexdigest()
            return {
                "email_found": True,
                "stored_password_format": f"salt: {salt[:10]}... hash: {stored_hash[:10]}...",
                "test_hash": test_hash[:10] + "...",
                "passwords_match": test_hash == stored_hash,
                "password_correct": check_pw(password, stored)
            }
    return {"email_found": False, "message": "Email not found in database"}

if __name__=="__main__":
    import uvicorn
    print("\n🎬 YouTube AI Creator v6.0 (HIGH QUALITY)\nhttp://localhost:8000/docs\n")
    uvicorn.run("main:app",host="0.0.0.0",port=8000,reload=True)
