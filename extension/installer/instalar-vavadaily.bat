@echo off
setlocal EnableExtensions EnableDelayedExpansion
chcp 65001 >nul
title Instalar extensão do VavaDaily
color 0F

if not defined LOCALAPPDATA set "LOCALAPPDATA=%USERPROFILE%\AppData\Local"
if not defined TEMP set "TEMP=%LOCALAPPDATA%\Temp"
set "PS_EXE=%SystemRoot%\System32\WindowsPowerShell\v1.0\powershell.exe"
set "CURL_EXE=%SystemRoot%\System32\curl.exe"
set "SITE_URL=https://vavadaily.vercel.app"
set "ZIP_URL=%SITE_URL%/downloads/vavadaily-extensao.zip"
set "INSTALL_DIR=%LOCALAPPDATA%\VavaDailyExtensao"
set "ZIP_FILE=%TEMP%\vavadaily-extensao.zip"
set "STAGE_DIR=%TEMP%\VavaDailyExtensao-staging"
set "VD_ZIP_URL=%ZIP_URL%"
set "VD_ZIP_FILE=%ZIP_FILE%"
set "VD_STAGE_DIR=%STAGE_DIR%"
set "VD_INSTALL_DIR=%INSTALL_DIR%"
set "VD_BACKUP_DIR=%LOCALAPPDATA%\VavaDailyExtensao-backup"

echo ============================================================
echo  VavaDaily - instalar extensão no PC
echo ============================================================
echo.
echo Este arquivo não pede administrador.
echo Ele baixa a extensão somente de vavadaily.vercel.app.
echo A extensão funciona ao abrir o navegador pelo atalho VavaDaily.
echo Abrir o navegador pelo ícone normal não carrega a extensão.
echo Para atualizar depois, execute este arquivo de novo.
echo.

echo [1/4] Baixando a extensão...
if exist "%ZIP_FILE%" del /q "%ZIP_FILE%" >nul 2>&1
set "DOWNLOAD_OK="
if exist "%CURL_EXE%" (
  "%CURL_EXE%" -L --fail --progress-bar --connect-timeout 15 --max-time 180 --retry 2 --retry-delay 2 --output "%ZIP_FILE%" "%ZIP_URL%"
  if not errorlevel 1 set "DOWNLOAD_OK=1"
)
if not defined DOWNLOAD_OK (
  "%PS_EXE%" -NoProfile -ExecutionPolicy Bypass -Command "try { [Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12; $ProgressPreference = 'SilentlyContinue'; Invoke-WebRequest -UseBasicParsing -Uri $env:VD_ZIP_URL -OutFile $env:VD_ZIP_FILE -ErrorAction Stop } catch { exit 1 }"
  if not errorlevel 1 set "DOWNLOAD_OK=1"
)
if not defined DOWNLOAD_OK goto :download_fail
if not exist "%ZIP_FILE%" goto :download_fail
for %%F in ("%ZIP_FILE%") do if %%~zF LSS 1000 goto :download_fail

echo [2/4] Extraindo e conferindo o pacote...
if exist "%STAGE_DIR%" rmdir /s /q "%STAGE_DIR%" >nul 2>&1
mkdir "%STAGE_DIR%" >nul 2>&1
if not exist "%STAGE_DIR%" goto :extract_fail
"%PS_EXE%" -NoProfile -ExecutionPolicy Bypass -Command "try { Expand-Archive -LiteralPath $env:VD_ZIP_FILE -DestinationPath $env:VD_STAGE_DIR -Force -ErrorAction Stop; $m = Get-Content -LiteralPath (Join-Path $env:VD_STAGE_DIR 'manifest.json') -Raw -ErrorAction Stop | ConvertFrom-Json -ErrorAction Stop; if ($m.manifest_version -ne 3) { exit 2 }; if ($m.background.service_worker -and -not (Test-Path -LiteralPath (Join-Path $env:VD_STAGE_DIR $m.background.service_worker))) { exit 2 } } catch { exit 1 }"
if errorlevel 1 goto :extract_fail
if not exist "%STAGE_DIR%\manifest.json" goto :extract_fail

"%PS_EXE%" -NoProfile -ExecutionPolicy Bypass -Command "try { if (Test-Path -LiteralPath $env:VD_BACKUP_DIR) { Remove-Item -LiteralPath $env:VD_BACKUP_DIR -Recurse -Force -ErrorAction Stop }; $had = $false; if (Test-Path -LiteralPath $env:VD_INSTALL_DIR) { Move-Item -LiteralPath $env:VD_INSTALL_DIR -Destination $env:VD_BACKUP_DIR -ErrorAction Stop; $had = $true }; try { Move-Item -LiteralPath $env:VD_STAGE_DIR -Destination $env:VD_INSTALL_DIR -ErrorAction Stop } catch { if ($had) { Remove-Item -LiteralPath $env:VD_INSTALL_DIR -Recurse -Force -ErrorAction SilentlyContinue; Move-Item -LiteralPath $env:VD_BACKUP_DIR -Destination $env:VD_INSTALL_DIR -ErrorAction SilentlyContinue }; throw }; if ($had) { Remove-Item -LiteralPath $env:VD_BACKUP_DIR -Recurse -Force -ErrorAction SilentlyContinue } } catch { exit 1 }"
if errorlevel 1 goto :replace_fail
if not exist "%INSTALL_DIR%\manifest.json" goto :replace_fail
call :write_uninstaller
if not exist "%INSTALL_DIR%\desinstalar-vavadaily.bat" goto :replace_fail

echo [3/4] Procurando navegadores...
set "CHROME_EXE="
set "EDGE_EXE="
set "BRAVE_EXE="
set "VIVALDI_EXE="
set "OPERA_EXE="
set "OPERAGX_EXE="

call :find_exe CHROME_EXE "%ProgramFiles%\Google\Chrome\Application\chrome.exe" "%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe" "%LOCALAPPDATA%\Google\Chrome\Application\chrome.exe"
call :find_exe EDGE_EXE "%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe" "%ProgramFiles%\Microsoft\Edge\Application\msedge.exe" "%LOCALAPPDATA%\Microsoft\Edge\Application\msedge.exe"
call :find_exe BRAVE_EXE "%LOCALAPPDATA%\BraveSoftware\Brave-Browser\Application\brave.exe" "%ProgramFiles%\BraveSoftware\Brave-Browser\Application\brave.exe" "%ProgramFiles(x86)%\BraveSoftware\Brave-Browser\Application\brave.exe"
call :find_exe VIVALDI_EXE "%LOCALAPPDATA%\Vivaldi\Application\vivaldi.exe" "%ProgramFiles%\Vivaldi\Application\vivaldi.exe" "%ProgramFiles(x86)%\Vivaldi\Application\vivaldi.exe"
call :find_exe OPERA_EXE "%LOCALAPPDATA%\Programs\Opera\opera.exe" "%ProgramFiles%\Opera\opera.exe" "%ProgramFiles(x86)%\Opera\opera.exe"
call :find_exe OPERAGX_EXE "%LOCALAPPDATA%\Programs\Opera GX\opera.exe" "%ProgramFiles%\Opera GX\opera.exe" "%ProgramFiles(x86)%\Opera GX\opera.exe"

set "DEFAULT_PROGID="
for /f "tokens=3" %%P in ('reg query "HKCU\Software\Microsoft\Windows\Shell\Associations\UrlAssociations\http\UserChoice" /v ProgId 2^>nul ^| findstr /I /C:"ProgId"') do set "DEFAULT_PROGID=%%P"
if not defined DEFAULT_PROGID for /f "tokens=3" %%P in ('reg query "HKCU\Software\Microsoft\Windows\Shell\Associations\UrlAssociations\https\UserChoice" /v ProgId 2^>nul ^| findstr /I /C:"ProgId"') do set "DEFAULT_PROGID=%%P"
set "DEFAULT_NAME="
if /I "%DEFAULT_PROGID%"=="ChromeHTML" set "DEFAULT_NAME=Chrome"
if /I "%DEFAULT_PROGID%"=="MSEdgeHTM" set "DEFAULT_NAME=Edge"
if /I "%DEFAULT_PROGID%"=="MSEdgeHTML" set "DEFAULT_NAME=Edge"
if /I "%DEFAULT_PROGID%"=="BraveHTML" set "DEFAULT_NAME=Brave"
if /I "%DEFAULT_PROGID%"=="VivaldiHTM" set "DEFAULT_NAME=Vivaldi"
if /I "%DEFAULT_PROGID%"=="OperaStable" set "DEFAULT_NAME=Opera"
if /I "%DEFAULT_PROGID%"=="Opera" set "DEFAULT_NAME=Opera"
if /I "%DEFAULT_PROGID%"=="OperaGXStable" set "DEFAULT_NAME=Opera GX"
if /I "%DEFAULT_PROGID%"=="FirefoxURL" set "DEFAULT_NAME=Firefox"
if /I "%DEFAULT_PROGID%"=="FirefoxHTML" set "DEFAULT_NAME=Firefox"

set /a DISPLAY_COUNT=0
if defined DEFAULT_NAME call :add_display "%DEFAULT_NAME%"
call :add_display "Chrome"
call :add_display "Edge"
call :add_display "Brave"
call :add_display "Vivaldi"
call :add_display "Opera"
call :add_display "Opera GX"

if %DISPLAY_COUNT% EQU 0 goto :no_browser

:choose_browsers
echo.
echo Navegadores encontrados:
if /I "%DEFAULT_NAME%"=="Firefox" echo Seu navegador padrão é o Firefox, que não usa este atalho. Escolha um navegador Chromium da lista.
for /L %%I in (1,1,%DISPLAY_COUNT%) do call :show_browser %%I
echo.
set "CHOICE="
set /p "CHOICE=Digite os números separados por vírgula, T para todos, ou Enter para a opção 1: "
if not defined CHOICE set "CHOICE=1"
for /L %%I in (1,1,%DISPLAY_COUNT%) do set "SELECTED_%%I="
set /a SELECTED_COUNT=0
set "CHOICE_INVALID="
if /I "!CHOICE!"=="T" goto :select_all
set "CHOICE=!CHOICE:,= !"
for %%C in (!CHOICE!) do call :select_index %%C
goto :selection_done

:select_all
for /L %%I in (1,1,%DISPLAY_COUNT%) do set "SELECTED_%%I=1"
set /a SELECTED_COUNT=%DISPLAY_COUNT%

:selection_done
if defined CHOICE_INVALID goto :invalid_choice
if %SELECTED_COUNT% EQU 0 goto :invalid_choice
goto :create_shortcuts

:invalid_choice
echo.
echo Opção inválida. Digite somente números da lista, separados por vírgula, ou T para todos.
goto :choose_browsers

:create_shortcuts
echo.
echo [4/4] Criando atalhos...
set "SHORTCUT_FAIL="
set "RUNNING_WARN="
set "FIRST_EXE="
set "FIRST_PROC="
set "FIRST_NAME="
set "CHROME_GUIDED="
"%PS_EXE%" -NoProfile -ExecutionPolicy Bypass -Command "try { $dirs = @([Environment]::GetFolderPath('Desktop'), (Join-Path ([Environment]::GetFolderPath('StartMenu')) 'Programs')); foreach ($dir in $dirs) { if ([string]::IsNullOrWhiteSpace($dir)) { continue }; Get-ChildItem -LiteralPath $dir -Filter 'VavaDaily*.lnk' -ErrorAction SilentlyContinue | Remove-Item -Force -ErrorAction SilentlyContinue } } catch { }"
for /L %%I in (1,1,%DISPLAY_COUNT%) do if defined SELECTED_%%I call :create_shortcut %%I
if defined SHORTCUT_FAIL goto :shortcut_fail

echo.
echo Pronto. Atalhos criados na área de trabalho e no Menu Iniciar.
echo Use o atalho VavaDaily para abrir o navegador com a extensão.
echo Nos navegadores com atalho automático, abrir pelo ícone normal não carrega a extensão.
echo Para atualizar, execute este instalador de novo.
echo Para remover, execute desinstalar-vavadaily.bat dentro de:
echo %INSTALL_DIR%
echo.
if defined CHROME_GUIDED call :chrome_guided
tasklist /FI "IMAGENAME eq !FIRST_PROC!" 2>nul | find /I "!FIRST_PROC!" >nul
set "TASK_RC=%ERRORLEVEL%"
if %TASK_RC% EQU 0 if /I not "!FIRST_NAME!"=="Chrome" echo Aviso: !FIRST_NAME! está aberto agora. Feche todas as janelas dele e abra pelo atalho VavaDaily.
if %TASK_RC% EQU 0 if /I not "!FIRST_NAME!"=="Chrome" goto :finish_pause
if defined RUNNING_WARN goto :finish_pause
choice /C SN /N /M "Quer abrir o VavaDaily agora? [S/N] "
if errorlevel 2 goto :finish_pause
if /I "!FIRST_NAME!"=="Chrome" start "" "!FIRST_EXE!" https://vavadaily.vercel.app
if /I not "!FIRST_NAME!"=="Chrome" start "" "!FIRST_EXE!" --load-extension="!INSTALL_DIR!" https://vavadaily.vercel.app

:finish_pause
echo.
pause
exit /b 0

:chrome_guided
echo.
echo ============================================================
echo  Passo único no Google Chrome
echo ============================================================
echo O Chrome atual não aceita carregar extensão por atalho.
echo Então, uma única vez, carrega a pasta da extensão na mão:
echo.
echo   1. Vou abrir a página de extensões do Chrome.
echo   2. Liga o Modo do desenvolvedor, no canto da página.
echo   3. Toca em Carregar sem compactação.
echo   4. Escolhe a pasta abaixo. O caminho já foi copiado pra
echo      área de transferência, é só colar no seletor de pasta.
echo.
echo Pasta da extensão:
echo !INSTALL_DIR!
echo.
"%PS_EXE%" -NoProfile -ExecutionPolicy Bypass -Command "try { Set-Clipboard -Value $env:VD_INSTALL_DIR } catch { }"
start "" "!CHROME_EXE!" chrome://extensions
echo Depois de carregar, a extensão fica instalada no Chrome e
echo funciona também pelo ícone normal. Mantém o Modo do
echo desenvolvedor ligado, senão o Chrome desliga a extensão.
echo.
pause
goto :eof

:download_fail
echo.
echo Não consegui baixar a extensão de vavadaily.vercel.app.
echo Confira sua internet e execute este arquivo de novo.
echo.
pause
exit /b 1

:extract_fail
echo.
echo O pacote baixado não pôde ser extraído ou não parece válido.
echo Execute este arquivo de novo. Se continuar falhando, baixe o .bat outra vez pelo site.
echo.
pause
exit /b 1

:replace_fail
echo.
echo Não consegui substituir a pasta da extensão.
echo Feche o navegador por completo e execute este arquivo de novo.
echo Pasta: %INSTALL_DIR%
echo.
pause
exit /b 1

:no_browser
echo.
echo Não encontrei Chrome, Edge, Brave, Vivaldi, Opera ou Opera GX neste PC.
if /I "%DEFAULT_NAME%"=="Firefox" echo Seu navegador padrão é o Firefox. Este atalho funciona em navegadores Chromium; no Firefox, use a instalação manual da página da extensão.
echo Instale um navegador Chromium suportado ou use a instalação manual em https://vavadaily.vercel.app/extensao
echo.
pause
exit /b 1

:shortcut_fail
echo.
echo A extensão foi baixada, mas não consegui criar todos os atalhos.
echo Execute este arquivo de novo. Se continuar falhando, use a instalação manual em https://vavadaily.vercel.app/extensao
echo.
pause
exit /b 1

:find_exe
set "%~1="
set "FE_VAR=%~1"
shift
:find_exe_loop
if "%~1"=="" goto :eof
if exist "%~1" set "%FE_VAR%=%~1"
if defined %FE_VAR% goto :eof
shift
goto :find_exe_loop

:add_display
set "AD_NAME=%~1"
set "AD_EXE="
set "AD_PROC="
if /I "%AD_NAME%"=="Chrome" set "AD_EXE=%CHROME_EXE%"
if /I "%AD_NAME%"=="Chrome" set "AD_PROC=chrome.exe"
if /I "%AD_NAME%"=="Edge" set "AD_EXE=%EDGE_EXE%"
if /I "%AD_NAME%"=="Edge" set "AD_PROC=msedge.exe"
if /I "%AD_NAME%"=="Brave" set "AD_EXE=%BRAVE_EXE%"
if /I "%AD_NAME%"=="Brave" set "AD_PROC=brave.exe"
if /I "%AD_NAME%"=="Vivaldi" set "AD_EXE=%VIVALDI_EXE%"
if /I "%AD_NAME%"=="Vivaldi" set "AD_PROC=vivaldi.exe"
if /I "%AD_NAME%"=="Opera" set "AD_EXE=%OPERA_EXE%"
if /I "%AD_NAME%"=="Opera" set "AD_PROC=opera.exe"
if /I "%AD_NAME%"=="Opera GX" set "AD_EXE=%OPERAGX_EXE%"
if /I "%AD_NAME%"=="Opera GX" set "AD_PROC=opera.exe"
if not defined AD_EXE goto :eof
set "AD_DUP="
for /L %%I in (1,1,%DISPLAY_COUNT%) do if /I "!DISPLAY_NAME_%%I!"=="%AD_NAME%" set "AD_DUP=1"
if defined AD_DUP goto :eof
set /a DISPLAY_COUNT+=1
set "DISPLAY_NAME_!DISPLAY_COUNT!=%AD_NAME%"
set "DISPLAY_EXE_!DISPLAY_COUNT!=%AD_EXE%"
set "DISPLAY_PROC_!DISPLAY_COUNT!=%AD_PROC%"
goto :eof

:show_browser
set "SB_MARK="
if /I "!DISPLAY_NAME_%~1!"=="%DEFAULT_NAME%" set "SB_MARK= (navegador padrão)"
echo   %~1. !DISPLAY_NAME_%~1!!SB_MARK!
goto :eof

:select_index
set "SI_RAW=%~1"
set /a SI_N=0
echo(!SI_RAW!| findstr /r /c:"^[0-9][0-9]*$" >nul
if errorlevel 1 set "CHOICE_INVALID=1"
if defined CHOICE_INVALID goto :eof
:si_strip
if "%SI_RAW%"=="0" goto :si_ready
if not "%SI_RAW:~0,1%"=="0" goto :si_ready
set "SI_RAW=%SI_RAW:~1%"
goto :si_strip
:si_ready
set /a SI_N=%SI_RAW%
if %SI_N% LSS 1 set "CHOICE_INVALID=1"
if %SI_N% GTR %DISPLAY_COUNT% set "CHOICE_INVALID=1"
if defined CHOICE_INVALID goto :eof
if not defined SELECTED_!SI_N! set /a SELECTED_COUNT+=1
set "SELECTED_!SI_N!=1"
goto :eof

:create_shortcut
set "VD_EXE=!DISPLAY_EXE_%~1!"
set "VD_PROC=!DISPLAY_PROC_%~1!"
set "VD_NAME=!DISPLAY_NAME_%~1!"
if not defined FIRST_EXE set "FIRST_EXE=!VD_EXE!"
if not defined FIRST_PROC set "FIRST_PROC=!VD_PROC!"
if not defined FIRST_NAME set "FIRST_NAME=!VD_NAME!"
set "VD_SHORTCUT=VavaDaily"
if %SELECTED_COUNT% GTR 1 set "VD_SHORTCUT=VavaDaily (!VD_NAME!)"
set "VD_DIR=%INSTALL_DIR%"
set "VD_CHROME="
if /I "!VD_NAME!"=="Chrome" set "VD_CHROME=1"
if /I "!VD_NAME!"=="Chrome" set "CHROME_GUIDED=1"
"%PS_EXE%" -NoProfile -ExecutionPolicy Bypass -Command "try { $ws = New-Object -ComObject WScript.Shell; $desktop = [Environment]::GetFolderPath('Desktop'); if ([string]::IsNullOrWhiteSpace($desktop)) { $desktop = Join-Path $env:USERPROFILE 'Desktop' }; $dirs = @($desktop, (Join-Path ([Environment]::GetFolderPath('StartMenu')) 'Programs')); foreach ($dir in $dirs) { if ([string]::IsNullOrWhiteSpace($dir)) { continue }; if (-not (Test-Path -LiteralPath $dir)) { New-Item -ItemType Directory -Path $dir -Force | Out-Null }; $path = Join-Path $dir ($env:VD_SHORTCUT + '.lnk'); $link = $ws.CreateShortcut($path); $link.TargetPath = $env:VD_EXE; $q = [char]34; if ($env:VD_CHROME -eq '1') { $link.Arguments = 'https://vavadaily.vercel.app' } else { $link.Arguments = '--load-extension=' + $q + $env:VD_DIR + $q + ' https://vavadaily.vercel.app' }; $link.WorkingDirectory = $env:VD_DIR; $icon = Join-Path $env:VD_DIR 'vavadaily.ico'; if (Test-Path -LiteralPath $icon) { $link.IconLocation = $icon + ',0' }; $link.Description = 'VavaDaily com extensão de login de 1 clique'; $link.Save() } } catch { exit 1 }"
set "PS_RC=%ERRORLEVEL%"
if %PS_RC% NEQ 0 set "SHORTCUT_FAIL=1"
if %PS_RC% NEQ 0 echo Não consegui criar o atalho para !VD_NAME!.
if %PS_RC% EQU 0 echo Atalho criado para !VD_NAME!: !VD_SHORTCUT!
tasklist /FI "IMAGENAME eq !VD_PROC!" 2>nul | find /I "!VD_PROC!" >nul
set "TASK_RC=%ERRORLEVEL%"
if %TASK_RC% EQU 0 set "RUNNING_WARN=1"
if %TASK_RC% EQU 0 echo Aviso: !VD_NAME! está aberto. Feche todas as janelas dele antes de usar o atalho, senão a extensão pode não carregar.
goto :eof

:write_uninstaller
set "UNINSTALLER=%INSTALL_DIR%\desinstalar-vavadaily.bat"
> "%UNINSTALLER%" echo @echo off
>>"%UNINSTALLER%" echo setlocal EnableExtensions
>>"%UNINSTALLER%" echo chcp 65001 ^>nul
>>"%UNINSTALLER%" echo title Desinstalar extensão do VavaDaily
>>"%UNINSTALLER%" echo if /I "%%~1"=="--executar" goto :executar
>>"%UNINSTALLER%" echo copy /y "%%~f0" "%%TEMP%%\desinstalar-vavadaily-executar.bat" ^>nul
>>"%UNINSTALLER%" echo start "" "%%TEMP%%\desinstalar-vavadaily-executar.bat" --executar
>>"%UNINSTALLER%" echo exit /b 0
>>"%UNINSTALLER%" echo :executar
>>"%UNINSTALLER%" echo set "INSTALL_DIR=%%LOCALAPPDATA%%\VavaDailyExtensao"
>>"%UNINSTALLER%" echo set "DESKTOP_DIR=%%USERPROFILE%%\Desktop"
>>"%UNINSTALLER%" echo for /f "tokens=2,*" %%%%A in ('reg query "HKCU\Software\Microsoft\Windows\CurrentVersion\Explorer\User Shell Folders" /v Desktop 2^^^>nul ^^^| findstr /I /C:"Desktop"') do set "DESKTOP_DIR=%%%%B"
>>"%UNINSTALLER%" echo call set "DESKTOP_DIR=%%DESKTOP_DIR%%"
>>"%UNINSTALLER%" echo echo Removendo atalhos...
>>"%UNINSTALLER%" echo del /q "%%DESKTOP_DIR%%\VavaDaily*.lnk" ^>nul 2^>^&1
>>"%UNINSTALLER%" echo del /q "%%APPDATA%%\Microsoft\Windows\Start Menu\Programs\VavaDaily*.lnk" ^>nul 2^>^&1
>>"%UNINSTALLER%" echo echo Removendo arquivos...
>>"%UNINSTALLER%" echo timeout /t 1 /nobreak ^>nul 2^>^&1
>>"%UNINSTALLER%" echo rmdir /s /q "%%INSTALL_DIR%%" ^>nul 2^>^&1
>>"%UNINSTALLER%" echo rmdir /s /q "%%LOCALAPPDATA%%\VavaDailyExtensao-backup" ^>nul 2^>^&1
>>"%UNINSTALLER%" echo del /q "%%TEMP%%\vavadaily-extensao.zip" ^>nul 2^>^&1
>>"%UNINSTALLER%" echo if exist "%%INSTALL_DIR%%" echo Não consegui apagar tudo. Feche o navegador e execute de novo: "%%TEMP%%\desinstalar-vavadaily-executar.bat" --executar
>>"%UNINSTALLER%" echo if not exist "%%INSTALL_DIR%%" echo Pronto. Extensão e atalhos removidos.
>>"%UNINSTALLER%" echo pause
>>"%UNINSTALLER%" echo exit /b 0
goto :eof
