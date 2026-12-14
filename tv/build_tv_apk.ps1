$ErrorActionPreference = "Stop"

$Root = $PSScriptRoot
$DesktopDist = Join-Path (Split-Path $Root -Parent) "Fizya12-Desktop\dist"
$FontsDir = Join-Path (Split-Path $Root -Parent) "Fizya12-Desktop\src\assets\fonts"
$OutRootApk = Join-Path (Split-Path $Root -Parent) "Fizya12-Kurdistan-SmartTV.apk"

$SdkDir = "C:\Users\Shko\AppData\Local\Android\Sdk"
$BuildTools = Join-Path $SdkDir "build-tools\36.1.0"
$AndroidJar = Join-Path $SdkDir "platforms\android-36\android.jar"

$Aapt2 = Join-Path $BuildTools "aapt2.exe"
$D8 = Join-Path $BuildTools "d8.bat"
$ZipAlign = Join-Path $BuildTools "zipalign.exe"
$ApkSigner = Join-Path $BuildTools "apksigner.bat"

$AssetsWww = Join-Path $Root "app\src\main\assets\www"
$ResDir = Join-Path $Root "app\src\main\res"
$Manifest = Join-Path $Root "app\src\main\AndroidManifest.xml"
$JavaSrc = Join-Path $Root "app\src\main\java\krd\edu\fizya12\tv\MainTvActivity.java"
$BuildDir = Join-Path $Root "build"
$ReleaseDir = Join-Path $Root "release"
$KeystoreDir = Join-Path $Root "keystore"
$KeystorePath = Join-Path $KeystoreDir "fizya12-tv-release.jks"
$ReleaseApk = Join-Path $ReleaseDir "Fizya12-Kurdistan-SmartTV.apk"

Write-Host "=============================================================="
Write-Host " Fizya 12 Kurdistan — Offline Smart TV APK Builder (v3.1.0)"
Write-Host "=============================================================="

if (-not (Test-Path (Join-Path $DesktopDist "index.html"))) {
    throw "Desktop dist/index.html not found! Build Fizya12-Desktop first."
}

Write-Host "[1/10] Generating Android TV Leanback banners & square icons ..."
$ToolClasses = Join-Path $BuildDir "tool-classes"
New-Item -ItemType Directory -Force -Path $ToolClasses | Out-Null
javac --release 11 -d $ToolClasses (Join-Path $Root "scripts\GenerateTvGraphics.java") (Join-Path $Root "scripts\MergeDex.java")
if ($LASTEXITCODE -ne 0) { throw "Failed compiling TV build helper scripts" }
java -cp $ToolClasses GenerateTvGraphics $ResDir $FontsDir
if ($LASTEXITCODE -ne 0) { throw "Failed generating TV Leanback graphics" }

Write-Host "[2/10] Syncing offline web dist/ into app/src/main/assets/www/ ..."
if (Test-Path $AssetsWww) { Remove-Item -Recurse -Force $AssetsWww }
New-Item -ItemType Directory -Force -Path $AssetsWww | Out-Null
Copy-Item -Path (Join-Path $DesktopDist "*") -Destination $AssetsWww -Recurse -Force

Write-Host "[3/10] Preparing clean build directories ..."
$GenDir = Join-Path $BuildDir "gen"
$ClassesDir = Join-Path $BuildDir "classes"
$DexDir = Join-Path $BuildDir "dex"
foreach ($d in @($GenDir, $ClassesDir, $DexDir, $ReleaseDir, $KeystoreDir)) {
    if ($d -ne $KeystoreDir -and (Test-Path $d)) { Remove-Item -Recurse -Force $d }
    New-Item -ItemType Directory -Force -Path $d | Out-Null
}

Write-Host "[4/10] Compiling Android TV resources (aapt2 compile) ..."
$ResZip = Join-Path $BuildDir "res.zip"
if (Test-Path $ResZip) { Remove-Item -Force $ResZip }
& $Aapt2 compile --dir $ResDir -o $ResZip
if ($LASTEXITCODE -ne 0) { throw "aapt2 compile failed" }

Write-Host "[5/10] Linking Android TV manifest, banner & assets (aapt2 link) ..."
$LinkedApk = Join-Path $BuildDir "linked.apk"
if (Test-Path $LinkedApk) { Remove-Item -Force $LinkedApk }
& $Aapt2 link `
    -o $LinkedApk `
    -I $AndroidJar `
    --manifest $Manifest `
    -A (Join-Path $Root "app\src\main\assets") `
    --java $GenDir `
    --min-sdk-version 24 `
    --target-sdk-version 35 `
    --version-code 31 `
    --version-name "3.1.0-tv" `
    -R $ResZip `
    --auto-add-overlay
if ($LASTEXITCODE -ne 0) { throw "aapt2 link failed" }

Write-Host "[6/10] Compiling Java sources (javac --release 11) ..."
$RJava = Get-ChildItem -Path $GenDir -Recurse -Filter "R.java" | Select-Object -ExpandProperty FullName
javac --release 11 -encoding UTF-8 -cp $AndroidJar -d $ClassesDir $JavaSrc $RJava
if ($LASTEXITCODE -ne 0) { throw "javac failed" }

Write-Host "[7/10] Converting bytecode to DEX (d8 --min-api 24) ..."
$ClassFiles = Get-ChildItem -Path $ClassesDir -Recurse -Filter "*.class" | Select-Object -ExpandProperty FullName
& $D8 --release --min-api 24 --lib $AndroidJar --output $DexDir $ClassFiles
if ($LASTEXITCODE -ne 0) { throw "d8 failed" }

Write-Host "[8/10] Packing classes.dex into unsigned TV APK ..."
$UnsignedApk = Join-Path $BuildDir "unsigned.apk"
if (Test-Path $UnsignedApk) { Remove-Item -Force $UnsignedApk }
java -cp $ToolClasses MergeDex $LinkedApk (Join-Path $DexDir "classes.dex") $UnsignedApk
if ($LASTEXITCODE -ne 0) { throw "MergeDex failed" }

Write-Host "[9/10] Aligning APK (zipalign -p -f 4) ..."
$AlignedApk = Join-Path $BuildDir "aligned.apk"
if (Test-Path $AlignedApk) { Remove-Item -Force $AlignedApk }
& $ZipAlign -p -f 4 $UnsignedApk $AlignedApk
if ($LASTEXITCODE -ne 0) { throw "zipalign failed" }
& $ZipAlign -c -p 4 $AlignedApk
if ($LASTEXITCODE -ne 0) { throw "zipalign verification failed" }

Write-Host "[10/10] Signing & verifying final Smart TV APK (v2+v3) ..."
if (-not (Test-Path $KeystorePath)) {
    keytool -genkeypair -v -keystore $KeystorePath -storetype PKCS12 -storepass "Fizya12TV2026!" -keypass "Fizya12TV2026!" -alias "fizya12tv" -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=Fizya12 Kurdistan TV, OU=Offline Education, O=Fizya12, C=IQ"
    if ($LASTEXITCODE -ne 0) { throw "keytool failed" }
}

if (Test-Path $ReleaseApk) { Remove-Item -Force $ReleaseApk }
& $ApkSigner sign `
    --ks $KeystorePath `
    --ks-key-alias "fizya12tv" `
    --ks-pass "pass:Fizya12TV2026!" `
    --key-pass "pass:Fizya12TV2026!" `
    --v1-signing-enabled false `
    --v2-signing-enabled true `
    --v3-signing-enabled true `
    --out $ReleaseApk `
    $AlignedApk
if ($LASTEXITCODE -ne 0) { throw "apksigner sign failed" }

Copy-Item -Path $ReleaseApk -Destination $OutRootApk -Force

Write-Host ""
Write-Host "--- Verifying Smart TV APK Signature ---"
& $ApkSigner verify --verbose --print-certs $ReleaseApk
if ($LASTEXITCODE -ne 0) { throw "apksigner verify failed" }

Write-Host ""
Write-Host "--- Smart TV APK Badging & Permissions ---"
$Badging = & $Aapt2 dump badging $ReleaseApk
$Badging | Where-Object { $_ -match "^(package:|sdkVersion:|targetSdkVersion:|application-label:|application:|launchable-activity:|leanback-launchable-activity:|uses-feature|uses-permission)" } | ForEach-Object { Write-Host "  $_" }

$Perms = & $Aapt2 dump permissions $ReleaseApk
$PermCount = ($Perms | Where-Object { $_ -match "uses-permission" }).Count
$SizeMB = [Math]::Round((Get-Item $ReleaseApk).Length / 1MB, 2)
Write-Host ""
Write-Host "SUCCESS! Signed 100% offline Smart TV APK built ($SizeMB MB, $PermCount permissions):"
Write-Host "  1. $ReleaseApk"
Write-Host "  2. $OutRootApk"
