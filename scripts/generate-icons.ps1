New-Item -ItemType Directory -Force -Path 'public\icons' | Out-Null

Add-Type -AssemblyName System.Drawing

$srcPath = 'C:\Users\gaura\Downloads\Gemini_Generated_Image_1w5qmc1w5qmc1w5q.png'
if (-not (Test-Path $srcPath)) {
    $srcPath = 'C:\Users\gaura\.gemini\antigravity\brain\90fb4dd7-8264-4a4a-b761-2dc967dceb29\.user_uploaded\media_1794641694539_36dbd503.png'
}

$srcImg = [System.Drawing.Image]::FromFile($srcPath)

function Resize-Image($img, $w, $h, $destPath, $paddingPercent = 0) {
    $bmp = New-Object System.Drawing.Bitmap($w, $h, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
    $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
    $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
    $g.CompositingQuality = [System.Drawing.Drawing2D.CompositingQuality]::HighQuality
    $g.Clear([System.Drawing.Color]::Transparent)

    $padX = [int]($w * $paddingPercent / 100)
    $padY = [int]($h * $paddingPercent / 100)
    $destW = $w - (2 * $padX)
    $destH = $h - (2 * $padY)

    $g.DrawImage($img, $padX, $padY, $destW, $destH)
    $g.Dispose()

    $bmp.Save($destPath, [System.Drawing.Imaging.ImageFormat]::Png)
    $bmp.Dispose()
    Write-Output "Generated $destPath ($w x $h)"
}

Resize-Image $srcImg 192 192 'public\icons\icon-192x192.png' 0
Resize-Image $srcImg 512 512 'public\icons\icon-512x512.png' 0
Resize-Image $srcImg 192 192 'public\icons\icon-maskable-192x192.png' 8
Resize-Image $srcImg 512 512 'public\icons\icon-maskable-512x512.png' 8
Resize-Image $srcImg 180 180 'public\icons\apple-touch-icon.png' 0
Resize-Image $srcImg 180 180 'public\apple-touch-icon.png' 0
Resize-Image $srcImg 512 512 'src\app\icon.png' 0
Resize-Image $srcImg 180 180 'src\app\apple-icon.png' 0

$srcImg.Dispose()

# Copy favicon
$icoPath = 'C:\Users\gaura\Downloads\Gemini_Generated_Image_1w5qmc1w5qmc1w5q-removebg-preview.ico'
if (Test-Path $icoPath) {
    Copy-Item -Force $icoPath 'public\favicon.ico'
    Copy-Item -Force $icoPath 'src\app\favicon.ico'
    Write-Output "Copied $icoPath to public\favicon.ico and src\app\favicon.ico"
}

# Also keep company logo ico if exists
$sdeIcoPath = 'C:\Users\gaura\Downloads\sde-removebg-preview.ico'
if (Test-Path $sdeIcoPath) {
    Copy-Item -Force $sdeIcoPath 'public\favicon-sde.ico'
    Write-Output "Copied $sdeIcoPath to public\favicon-sde.ico"
}

