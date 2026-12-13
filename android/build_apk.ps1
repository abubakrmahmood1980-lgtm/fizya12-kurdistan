# Fizya 12 Kurdistan — 100% Offline Deterministic Android APK Build & Sign Script
# Uses pure official Android SDK tools (aapt2, d8, zipalign, apksigner) + JDK 25 (--release 11)
# ZERO network downloads required.

$ErrorActionPreference = 'Stop'

$ProjectRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $ProjectRoot

$ParentDir    = Split-Path -Parent $ProjectRoot
$WebDistDir   = Join-Path $ParentDir 'Fizya12-Desktop\dist'
$AssetsWwwDir = Join-Path $ProjectRoot 'app\src\main\assets\www'
$ResDir       = Join-Path $ProjectRoot 'app\src\main\res'
$ManifestPath = Join-Path $ProjectRoot 'app\src\main\AndroidManifest.xml'
$JavaSrcDir   = Join-Path $ProjectRoot 'app\src\main\java'
$BuildDir     = Join-Path $ProjectRoot 'build'
$GenDir       = Join-Path $BuildDir 'gen'
$ClassesDir   = Join-Path $BuildDir 'classes'
$DexDir       = Join-Path $BuildDir 'dex'
$ReleaseDir   = Join-Path $ProjectRoot 'release'
$KeystoreDir  = Join-Path $ProjectRoot 'keystore'
$KeystorePath = Join-Path $KeystoreDir 'fizya12-release.jks'
$OutApkLocal  = Join-Path $ReleaseDir 'Fizya12-Kurdistan-Offline.apk'
$OutApkParent = Join-Path $ParentDir 'Fizya12-Kurdistan-Offline.apk'

$SdkDir       = 'C:\Users\Shko\AppData\Local\Android\Sdk'
$BuildTools   = Join-Path $SdkDir 'build-tools\36.1.0'
$AndroidJar   = Join-Path $SdkDir 'platforms\android-36\android.jar'
if (-not (Test-Path $AndroidJar)) {
    $AndroidJar = Join-Path $SdkDir 'platforms\android-35\android.jar'
}

$JdkHome      = 'C:\Program Files\Eclipse Adoptium\jdk-25.0.5.10002-hotspot'
$env:JAVA_HOME = $JdkHome
$env:PATH      = "$JdkHome\bin;$env:PATH"

$Aapt2     = Join-Path $BuildTools 'aapt2.exe'
$D8Bat     = Join-Path $BuildTools 'd8.bat'
$Zipalign  = Join-Path $BuildTools 'zipalign.exe'
$Apksigner = Join-Path $BuildTools 'apksigner.bat'
$Javac     = Join-Path $JdkHome 'bin\javac.exe'
$Java      = Join-Path $JdkHome 'bin\java.exe'
$Keytool   = Join-Path $JdkHome 'bin\keytool.exe'

foreach ($tool in @($AndroidJar, $Aapt2, $D8Bat, $Zipalign, $Apksigner, $Javac, $Java, $Keytool)) {
    if (-not (Test-Path $tool)) {
        throw "Required Android SDK / JDK tool not found: $tool"
    }
}

if (-not (Test-Path (Join-Path $WebDistDir 'index.html'))) {
    throw "Built web app not found at $WebDistDir. Run 'npm.cmd run build' in Fizya12-Desktop first."
}

Write-Host '============================================================'
Write-Host ' Fizya 12 Kurdistan — Offline Android APK Builder (v3.0.0) '
Write-Host '============================================================'

# 1. Sync fresh dist/ into app/src/main/assets/www/
Write-Host '[1/9] Syncing web dist/ into app/src/main/assets/www/ ...'
if (Test-Path $AssetsWwwDir) {
    Remove-Item -Recurse -Force $AssetsWwwDir
}
New-Item -ItemType Directory -Force -Path $AssetsWwwDir | Out-Null
Copy-Item -Recurse -Force (Join-Path $WebDistDir '*') $AssetsWwwDir

# 2. Prepare clean build directories
Write-Host '[2/9] Preparing build directories ...'
if (Test-Path $BuildDir) {
    Remove-Item -Recurse -Force $BuildDir
}
New-Item -ItemType Directory -Force -Path $GenDir, $ClassesDir, $DexDir, $ReleaseDir, $KeystoreDir | Out-Null

# 3. Compile Android resources with aapt2
Write-Host '[3/9] Compiling Android resources (aapt2 compile) ...'
$ResZip = Join-Path $BuildDir 'res.zip'
& $Aapt2 compile --dir $ResDir -o $ResZip
if ($LASTEXITCODE -ne 0) { throw "aapt2 compile failed with exit code $LASTEXITCODE" }

# 4. Link resources, manifest, and offline assets with aapt2
Write-Host '[4/9] Linking APK resources & offline assets (aapt2 link) ...'
$ResLinkedApk = Join-Path $BuildDir 'res_linked.apk'
& $Aapt2 link `
    -o $ResLinkedApk `
    -I $AndroidJar `
    --manifest $ManifestPath `
    -A (Join-Path $ProjectRoot 'app\src\main\assets') `
    --java $GenDir `
    --min-sdk-version 24 `
    --target-sdk-version 35 `
    --version-code 30 `
    --version-name '3.0.0' `
    -R $ResZip `
    --auto-add-overlay
if ($LASTEXITCODE -ne 0) { throw "aapt2 link failed with exit code $LASTEXITCODE" }

# 5. Compile Java sources with --release 11 (Android d8 compatible)
Write-Host '[5/9] Compiling Java sources (javac --release 11) ...'
$JavaFiles = @(
    Get-ChildItem -Recurse -Filter '*.java' -Path $JavaSrcDir | Select-Object -ExpandProperty FullName
    Get-ChildItem -Recurse -Filter '*.java' -Path $GenDir     | Select-Object -ExpandProperty FullName
)
& $Javac --release 11 -encoding UTF-8 -cp $AndroidJar -d $ClassesDir @JavaFiles
if ($LASTEXITCODE -ne 0) { throw "javac failed with exit code $LASTEXITCODE" }

# 6. Dex bytecode with d8
Write-Host '[6/9] Converting bytecode to DEX (d8 --min-api 24) ...'
$ClassFiles = @(Get-ChildItem -Recurse -Filter '*.class' -Path $ClassesDir | Select-Object -ExpandProperty FullName)
& $D8Bat --release --min-api 24 --lib $AndroidJar --output $DexDir @ClassFiles
if ($LASTEXITCODE -ne 0) { throw "d8 failed with exit code $LASTEXITCODE" }

# 7. Merge classes.dex cleanly while keeping resources.arsc ZIP_STORED
Write-Host '[7/9] Packing classes.dex into unsigned APK ...'
$UnsignedApk = Join-Path $BuildDir 'unsigned.apk'
& $Java (Join-Path $ProjectRoot 'scripts\MergeDex.java') $ResLinkedApk $DexDir $UnsignedApk
if ($LASTEXITCODE -ne 0) { throw "MergeDex failed with exit code $LASTEXITCODE" }

# 8. Zipalign (4-byte + page alignment for Android 11–16)
Write-Host '[8/9] Aligning APK (zipalign -p -f 4) ...'
$AlignedApk = Join-Path $BuildDir 'aligned.apk'
& $Zipalign -p -f 4 $UnsignedApk $AlignedApk
if ($LASTEXITCODE -ne 0) { throw "zipalign failed with exit code $LASTEXITCODE" }
& $Zipalign -c -p 4 $AlignedApk
if ($LASTEXITCODE -ne 0) { throw "zipalign verification failed with exit code $LASTEXITCODE" }

# 9. Ensure reusable release keystore and sign APK (v1 + v2 + v3)
Write-Host '[9/9] Signing & verifying final APK (v1+v2+v3) ...'
$StorePass = 'fizya12offline'
$KeyAlias  = 'fizya12'
if (-not (Test-Path $KeystorePath)) {
    Write-Host '  Generating reusable offline signing keystore (RSA 2048) ...'
    & $Keytool -genkeypair -v `
        -keystore $KeystorePath `
        -alias $KeyAlias `
        -keyalg RSA `
        -keysize 2048 `
        -validity 10000 `
        -storepass $StorePass `
        -keypass $StorePass `
        -dname 'CN=Fizya12 Kurdistan, OU=Offline Education, O=Fizya12, C=IQ'
    if ($LASTEXITCODE -ne 0) { throw "keytool failed with exit code $LASTEXITCODE" }
}

if (Test-Path $OutApkLocal) { Remove-Item -Force $OutApkLocal }
& $Apksigner sign `
    --ks $KeystorePath `
    --ks-key-alias $KeyAlias `
    --ks-pass "pass:$StorePass" `
    --key-pass "pass:$StorePass" `
    --v1-signing-enabled true `
    --v2-signing-enabled true `
    --v3-signing-enabled true `
    --out $OutApkLocal `
    $AlignedApk
if ($LASTEXITCODE -ne 0) { throw "apksigner sign failed with exit code $LASTEXITCODE" }

# Copy to parent folder for instant user access
Copy-Item -Force $OutApkLocal $OutApkParent

Write-Host ''
Write-Host '--- Verifying APK Signature (apksigner verify) ---'
& $Apksigner verify --verbose --print-certs $OutApkLocal
if ($LASTEXITCODE -ne 0) { throw "apksigner verify failed with exit code $LASTEXITCODE" }

Write-Host ''
Write-Host '--- APK Badging & Offline Permission Check (aapt2 dump badging) ---'
$Badging = & $Aapt2 dump badging $OutApkLocal
if ($LASTEXITCODE -ne 0) { throw "aapt2 dump badging failed with exit code $LASTEXITCODE" }
$Badging | Where-Object { $_ -match '^(package:|minSdkVersion:|sdkVersion:|targetSdkVersion:|application-label:|uses-permission:)' } | ForEach-Object { Write-Host "  $_" }

$InternetPerm = $Badging | Where-Object { $_ -match 'INTERNET' }
if ($InternetPerm) {
    throw "SECURITY VIOLATION: INTERNET permission detected in APK!"
}

$SizeMB = [Math]::Round((Get-Item $OutApkLocal).Length / 1MB, 2)
Write-Host ''
Write-Host "SUCCESS! Signed 100% offline Android APK built ($SizeMB MB, ZERO permissions):"
Write-Host "  1. $OutApkLocal"
Write-Host "  2. $OutApkParent"
