import imageio_ffmpeg as ff,subprocess
from PIL import Image,ImageFont,ImageDraw
exe=ff.get_ffmpeg_exe()
name='The Last Light.mp4'
subprocess.run([exe,'-loglevel','error','-y','-i','picture.mp4','-i','score.wav','-c:v','copy','-c:a','aac','-b:a','256k','-movflags','+faststart','-metadata','title=The Last Light',name],check=True)
assert ff.count_frames_and_secs(name)==(720,30.)
sheet=Image.new('RGB',(2160,2680),'#10191e')
d=ImageDraw.Draw(sheet)
def label(x,y,msg,size,color='#e6c383',face='bahnschrift.ttf'):
 d.text((x,y),msg,font=ImageFont.truetype(face,size),fill=color)
label(60,35,'The Last Light',78,'#fff1d2','times.ttf')
label(1534,75,'30 SEC     /     24 FPS     /     2.35 : 1',30)
for i,(sec,title) in enumerate(zip([1.62,5.29,7.4,11.68,13.76,18.43,20.65,23.6,26.7,28.47],['ORBIT','AWAKENING','THE LAST BUD','APPROACH','THE DECISION','TRANSFER','THE SHUTTERS','STILLNESS','BLOOM','AFTERGLOW'])):
 frame=round(sec*24)
 raw=subprocess.check_output([exe,'-loglevel','error','-ss',str(frame/24),'-i',name,'-frames:v','1','-f','rawvideo','-pix_fmt','rgb24','-'])
 im=Image.frombytes('RGB',(1920,816),raw)
 x=60+i%2*1032;y=157+i//2*496
 sheet.paste(im.resize((1008,428),Image.Resampling.LANCZOS),(x,y))
 label(x,y+442,f'{i+1:02}    /    '+title,24)
 label(x+866,y+442,f'00:{frame//24:02}:{frame%24:02}',24,'#a2bec0')
sheet.save('Contact Sheet.jpg',quality=96,subsampling=0)
sheet.resize((1080,1340)).save('review.jpg',quality=90)
