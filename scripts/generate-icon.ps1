param(
    [string]$OutputPath = (Join-Path $PSScriptRoot 'app-icon.png')
)

$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing

$size = 1024
$bmp = New-Object System.Drawing.Bitmap($size, $size, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
$g = [System.Drawing.Graphics]::FromImage($bmp)
$g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
$g.Clear([System.Drawing.Color]::Transparent)

$indigo = [System.Drawing.Color]::FromArgb(255, 79, 70, 229)
$white = [System.Drawing.Color]::FromArgb(255, 255, 255, 255)

$bg = New-Object System.Drawing.SolidBrush($indigo)
$radius = 210
$twoR = $radius * 2
$path = New-Object System.Drawing.Drawing2D.GraphicsPath
$path.AddArc(0, 0, $twoR, $twoR, 180, 90)
$path.AddArc($size - $twoR, 0, $twoR, $twoR, 270, 90)
$path.AddArc($size - $twoR, $size - $twoR, $twoR, $twoR, 0, 90)
$path.AddArc(0, $size - $twoR, $twoR, $twoR, 90, 90)
$path.CloseFigure()
$g.FillPath($bg, $path)

$rimPen = New-Object System.Drawing.Pen($white, 56)
$rimPen.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
$rimPen.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
$g.DrawEllipse($rimPen, 220, 220, 584, 584)

$handPen = New-Object System.Drawing.Pen($white, 52)
$handPen.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
$handPen.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
$g.DrawLine($handPen, 512, 512, 512, 408)
$g.DrawLine($handPen, 512, 512, 636, 560)

$dotBrush = New-Object System.Drawing.SolidBrush($white)
$g.FillEllipse($dotBrush, 482, 482, 60, 60)

$rimPen.Dispose()
$handPen.Dispose()
$bg.Dispose()
$dotBrush.Dispose()
$path.Dispose()
$g.Dispose()

$bmp.Save($OutputPath, [System.Drawing.Imaging.ImageFormat]::Png)
$bmp.Dispose()
Write-Output "Icono generado: $OutputPath"