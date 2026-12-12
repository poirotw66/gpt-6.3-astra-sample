THE LAST LIGHT  |  30 seconds  |  24 fps

Windows, Python 3.12, OpenGL 3.3 GPU. Uses the Windows fonts Times New Roman and Bahnschrift.
From this folder run
  python -m pip install -r requirements.txt
  python film.py test
  python film.py
  python sound.py
  python finish.py

film.py test produces ten low resolution lighting and framing checks.
film.py creates the procedural meshes, articulated animation, camera cuts, shadow and volumetric passes, title and supersampled picture.mp4. Edit greenhouse(), animate(t) and camera(t,x) to change the sets, poses and shot design. Times are in seconds.
sound.py synthesizes the music and effects as stereo score.wav. This mix is also included.
finish.py multiplexes picture and sound into The Last Light.mp4 and extracts Contact Sheet.jpg from the result.
No external models, audio samples or texture assets are needed.
