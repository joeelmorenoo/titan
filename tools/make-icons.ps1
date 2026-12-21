# Genera los iconos PNG de la app (pesa naranja sobre fondo de color).
Add-Type -AssemblyName System.Drawing
$out = Join-Path (Split-Path $PSScriptRoot -Parent) 'icons'
New-Item -ItemType Directory -Force $out | Out-Null

function New-Icon([int]$size, [string]$name, [double]$pad) {
  $bmp = New-Object System.Drawing.Bitmap $size, $size
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.SmoothingMode = 'AntiAlias'
  $bg = New-Object System.Drawing.Drawing2D.LinearGradientBrush (New-Object System.Drawing.Point 0, 0), (New-Object System.Drawing.Point $size, $size), ([System.Drawing.Color]::FromArgb(255, 255, 122, 58)), ([System.Drawing.Color]::FromArgb(255, 238, 64, 16))
  $g.FillRectangle($bg, 0, 0, $size, $size)

  # Pesa (dibujada en una cuadrícula de 100x100, escalada y centrada)
  $s = $size * (1 - 2 * $pad) / 100.0
  $o = $size * $pad
  $white = [System.Drawing.Brushes]::White
  function Add-Bar([double]$x, [double]$y, [double]$w, [double]$h, [double]$r) {
    $path = New-Object System.Drawing.Drawing2D.GraphicsPath
    $X = $o + $x * $s; $Y = $o + $y * $s; $W = $w * $s; $H = $h * $s; $Rr = [Math]::Max(1, $r * $s * 2)
    $path.AddArc($X, $Y, $Rr, $Rr, 180, 90); $path.AddArc($X + $W - $Rr, $Y, $Rr, $Rr, 270, 90)
    $path.AddArc($X + $W - $Rr, $Y + $H - $Rr, $Rr, $Rr, 0, 90); $path.AddArc($X, $Y + $H - $Rr, $Rr, $Rr, 90, 90)
    $path.CloseFigure(); $g.FillPath($white, $path)
  }
  Add-Bar 22 45 56 10 3      # barra
  Add-Bar 14 26 12 48 5      # discos grandes
  Add-Bar 74 26 12 48 5
  Add-Bar 5 35 10 30 4       # discos pequenos
  Add-Bar 85 35 10 30 4

  $bmp.Save((Join-Path $out $name), [System.Drawing.Imaging.ImageFormat]::Png)
  $g.Dispose(); $bmp.Dispose()
}

New-Icon 180 'apple-touch-icon.png' 0.16
New-Icon 192 'icon-192.png' 0.16
New-Icon 512 'icon-512.png' 0.16
New-Icon 512 'icon-maskable-512.png' 0.24
Write-Host "Iconos creados en $out"
