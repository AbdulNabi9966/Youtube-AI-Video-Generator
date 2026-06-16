"""Test the full pipeline"""
import asyncio, os, subprocess
from main import get_image, get_voice, create_video

async def test():
    script = {
        'title': 'Test Video',
        'scenes': [
            {'scene': 1, 'duration': 3, 'narration': 'Hello and welcome to this test video about nature.', 'prompt': 'beautiful sunset over ocean'},
            {'scene': 2, 'duration': 3, 'narration': 'The beauty of our world is truly amazing to behold.', 'prompt': 'green forest with sunlight'},
            {'scene': 3, 'duration': 3, 'narration': 'Thank you for watching this test video. Subscribe for more.', 'prompt': 'mountain landscape view'},
        ]
    }
    
    # Generate images
    print('\n' + '='*50)
    print('GENERATING IMAGES')
    print('='*50)
    images = []
    for s in script['scenes']:
        img = get_image(s['prompt'], s['scene'])
        size = os.path.getsize(img) if img and os.path.exists(img) else 0
        print(f'  Scene {s["scene"]}: {img} ({size} bytes)')
        images.append(img)
    
    # Generate voices
    print('\n' + '='*50)
    print('GENERATING VOICES')
    print('='*50)
    voices = []
    for s in script['scenes']:
        v = await get_voice(s['narration'], s['scene'], 'english', 'female')
        if v and os.path.exists(v):
            size = os.path.getsize(v)
            print(f'  Scene {s["scene"]}: OK ({size} bytes)')
        else:
            print(f'  Scene {s["scene"]}: FAILED')
        voices.append(v)
    
    # Create video
    print('\n' + '='*50)
    print('CREATING VIDEO')
    print('='*50)
    valid_voices = [v for v in voices if v and os.path.exists(v)]
    print(f'  Valid voices: {len(valid_voices)} out of {len(voices)}')
    
    video = create_video(script, images, voices, None)
    
    if video and os.path.exists(video):
        size_mb = os.path.getsize(video) / (1024*1024)
        print(f'\n  Video: {video}')
        print(f'  Size: {size_mb:.1f} MB')
        
        # Check audio
        result = subprocess.run(
            ['ffprobe', '-v', 'error', '-show_entries', 'stream=codec_type', 
             '-of', 'default=noprint_wrappers=1:nokey=1', video],
            capture_output=True, text=True
        )
        streams = result.stdout.strip().split('\n')
        if 'audio' in streams:
            print('  Audio: YES - Video has audio track!')
        else:
            print('  Audio: NO - Video is silent')
    else:
        print('  Video creation FAILED')

if __name__ == '__main__':
    asyncio.run(test())
