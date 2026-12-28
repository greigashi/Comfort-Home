The storefront serves pre-rendered H.264 clips. Running Vite does not require rendering.
Run bash tools/render.sh from the project root on Linux to recreate both versions.
Dependencies include Python 3 with Pillow, NumPy and SciPy, g++ with OpenMP,
and FFmpeg with libx264 and WebP support. Use an isolated build container for the temporary raw textures.
The camera advances through 121 poses, including the starting frame and the
2-second mark. The scroll controller in src/main.jsx targets this time range.
The geometry is calibrated for the current bed, baby and baby-phone images.
The build indexes each five-frame group in the MP4 using ffprobe. Deploy the video and its matching JSON index together. The browser holds up to 14 decoded frames and can fall back to seeking the same clip through a native video element.
