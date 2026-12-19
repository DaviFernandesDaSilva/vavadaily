; VavaDaily - Instalador da extensao (Windows, por usuario, sem admin)
;
; Instala a extensao do VavaDaily no navegador padrao da pessoa e,
; se ela quiser, tambem no Chrome, Edge, Brave e Vivaldi, usando a
; politica oficial ExtensionInstallForcelist (HKCU). O navegador
; baixa o CRX assinado do site e mantem a extensao atualizada via
; updates.xml. Sem modo desenvolvedor, sem loja.
;
; Opera nao aceita extensao forcada fora da loja dele, e o Firefox
; nao recebe extensao por politica sem XPI assinado: nesses casos o
; instalador orienta e abre a pagina com o passo a passo manual.
;
; Compilar: node extension/scripts/build-installer.mjs
; (gera o icon.ico e chama o makensis). Ou, na mao:
;   makensis extension\installer\vavadaily-instalador.nsi

Unicode True
RequestExecutionLevel user
SetCompressor /SOLID lzma

!include "MUI2.nsh"
!include "LogicLib.nsh"

!define APP_NAME "VavaDaily - Instalador da extensao"
!define APP_VERSION "1.1.0"
!define EXT_ID "gncodoclifmboofloolilbboffcpcfjn"
!define UPDATE_URL "https://vavadaily.vercel.app/downloads/updates.xml"
!define EXT_ENTRY "${EXT_ID};${UPDATE_URL}"
!define SITE_URL "https://vavadaily.vercel.app/extensao"
!define UNINSTALL_KEY "Software\Microsoft\Windows\CurrentVersion\Uninstall\VavaDailyExtensao"
!define STORE_KEY "Software\VavaDaily\ExtensaoInstalador"

Name "${APP_NAME}"
OutFile "..\dist\VavaDaily-Instalador-Extensao.exe"
InstallDir "$LOCALAPPDATA\VavaDailyExtensao"
BrandingText "VavaDaily"

!define MUI_ICON "icon.ico"
!define MUI_UNICON "icon.ico"
!define MUI_ABORTWARNING

VIProductVersion "1.1.0.0"
VIAddVersionKey "ProductName" "VavaDaily - Instalador da extensao"
VIAddVersionKey "FileDescription" "Instala a extensao do VavaDaily no navegador padrao, Chrome, Edge, Brave e Vivaldi"
VIAddVersionKey "FileVersion" "1.1.0.0"
VIAddVersionKey "ProductVersion" "1.1.0.0"
VIAddVersionKey "CompanyName" "VavaDaily"
VIAddVersionKey "LegalCopyright" "Ferramenta nao oficial, sem afiliacao com a Riot Games"

; --- Textos das paginas ---------------------------------------------
!define MUI_WELCOMEPAGE_TITLE "Extensao do VavaDaily no teu navegador"
!define MUI_WELCOMEPAGE_TEXT "Este instalador coloca a extensao do VavaDaily no teu navegador padrao e, se quiseres, tambem no Chrome, no Edge, no Brave e no Vivaldi. Sem modo desenvolvedor e sem loja de extensoes.$\r$\n$\r$\nEle usa o mecanismo oficial de politicas do navegador, o mesmo que empresas usam pra instalar extensoes. Por isso o navegador pode marcar a extensao como instalada por politica, com um icone de organizacao. E normal neste metodo.$\r$\n$\r$\nSe o teu navegador padrao for Firefox ou Opera, a instalacao automatica nao se aplica: no fim abrimos a pagina com o passo a passo manual.$\r$\n$\r$\nPra remover depois, usa o desinstalador em Configuracoes, em Aplicativos instalados. Nada alem da extensao e alterado."

!define MUI_COMPONENTSPAGE_TEXT_TOP "A primeira opcao instala no teu navegador padrao. As outras instalam em cada navegador da lista. Os navegadores detectados neste computador ja vem marcados."

!define MUI_FINISHPAGE_TITLE "Extensao instalada"
!define MUI_FINISHPAGE_TEXT "Pronto. A extensao do VavaDaily foi instalada nos navegadores escolhidos.$\r$\n$\r$\nSe o navegador estiver aberto, fecha e abre de novo pra extensao aparecer. Depois e so entrar no VavaDaily e tocar em Entrar com a Riot: o login cai direto na tua loja.$\r$\n$\r$\nSe teu navegador padrao for Firefox ou Opera, o botao abaixo abre a pagina direto na secao com o passo a passo deles.$\r$\n$\r$\nPra remover um dia: Configuracoes, Aplicativos instalados, VavaDaily - Extensao."
!define MUI_FINISHPAGE_RUN
!define MUI_FINISHPAGE_RUN_TEXT "Abrir o VavaDaily"
!define MUI_FINISHPAGE_RUN_FUNCTION OpenSite

!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_COMPONENTS
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH

!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_UNPAGE_FINISH

!insertmacro MUI_LANGUAGE "PortugueseBR"

; --- Variaveis --------------------------------------------------------
Var ChromeFound
Var EdgeFound
Var BraveFound
Var VivaldiFound
Var OperaFound
Var PolicyKey
Var SlotName
Var DefaultProgId
Var DefaultCode
Var DefaultName
Var DefaultSupported
Var GuideFirefox
Var GuideManual

Function OpenSite
  ${If} $GuideFirefox == 1
    ExecShell "open" "${SITE_URL}#firefox"
  ${ElseIf} $GuideManual == 1
    ExecShell "open" "${SITE_URL}#manual"
  ${Else}
    ExecShell "open" "${SITE_URL}"
  ${EndIf}
FunctionEnd

; --- Navegador padrao ---------------------------------------------------
; Le o ProgId associado a http no perfil do usuario e traduz pro
; navegador. ProgId desconhecido nao quebra nada: vira "unknown".
Function DetectDefaultBrowser
  StrCpy $DefaultProgId ""
  StrCpy $DefaultCode "unknown"
  StrCpy $DefaultName "nao identificado"
  StrCpy $DefaultSupported 0

  ReadRegStr $DefaultProgId HKCU "Software\Microsoft\Windows\Shell\Associations\UrlAssociations\http\UserChoice" "ProgId"
  ${If} $DefaultProgId == ""
    ReadRegStr $DefaultProgId HKCU "Software\Microsoft\Windows\Shell\Associations\UrlAssociations\https\UserChoice" "ProgId"
  ${EndIf}

  ${If} $DefaultProgId == "ChromeHTML"
    StrCpy $DefaultCode "chrome"
    StrCpy $DefaultName "Google Chrome"
    StrCpy $DefaultSupported 1
  ${ElseIf} $DefaultProgId == "MSEdgeHTM"
    StrCpy $DefaultCode "edge"
    StrCpy $DefaultName "Microsoft Edge"
    StrCpy $DefaultSupported 1
  ${ElseIf} $DefaultProgId == "BraveHTML"
    StrCpy $DefaultCode "brave"
    StrCpy $DefaultName "Brave"
    StrCpy $DefaultSupported 1
  ${ElseIf} $DefaultProgId == "VivaldiHTM"
    StrCpy $DefaultCode "vivaldi"
    StrCpy $DefaultName "Vivaldi"
    StrCpy $DefaultSupported 1
  ${ElseIf} $DefaultProgId == "OperaStable"
    StrCpy $DefaultCode "opera"
    StrCpy $DefaultName "Opera"
  ${ElseIf} $DefaultProgId == "Opera"
    StrCpy $DefaultCode "opera"
    StrCpy $DefaultName "Opera"
  ${ElseIf} $DefaultProgId == "FirefoxURL"
    StrCpy $DefaultCode "firefox"
    StrCpy $DefaultName "Mozilla Firefox"
  ${ElseIf} $DefaultProgId == "FirefoxHTML"
    StrCpy $DefaultCode "firefox"
    StrCpy $DefaultName "Mozilla Firefox"
  ${EndIf}
FunctionEnd

; --- Deteccao de navegadores ------------------------------------------
Function DetectBrowsers
  StrCpy $ChromeFound 0
  StrCpy $EdgeFound 0
  StrCpy $BraveFound 0
  StrCpy $VivaldiFound 0
  StrCpy $OperaFound 0

  ReadRegStr $0 HKCU "Software\Microsoft\Windows\CurrentVersion\App Paths\chrome.exe" ""
  ${If} $0 != ""
    StrCpy $ChromeFound 1
  ${EndIf}
  ReadRegStr $0 HKLM "Software\Microsoft\Windows\CurrentVersion\App Paths\chrome.exe" ""
  ${If} $0 != ""
    StrCpy $ChromeFound 1
  ${EndIf}
  ${If} ${FileExists} "$LOCALAPPDATA\Google\Chrome\Application\chrome.exe"
    StrCpy $ChromeFound 1
  ${EndIf}
  ${If} ${FileExists} "$PROGRAMFILES64\Google\Chrome\Application\chrome.exe"
    StrCpy $ChromeFound 1
  ${EndIf}
  ${If} ${FileExists} "$PROGRAMFILES\Google\Chrome\Application\chrome.exe"
    StrCpy $ChromeFound 1
  ${EndIf}

  ReadRegStr $0 HKCU "Software\Microsoft\Windows\CurrentVersion\App Paths\msedge.exe" ""
  ${If} $0 != ""
    StrCpy $EdgeFound 1
  ${EndIf}
  ReadRegStr $0 HKLM "Software\Microsoft\Windows\CurrentVersion\App Paths\msedge.exe" ""
  ${If} $0 != ""
    StrCpy $EdgeFound 1
  ${EndIf}
  ${If} ${FileExists} "$PROGRAMFILES64\Microsoft\Edge\Application\msedge.exe"
    StrCpy $EdgeFound 1
  ${EndIf}
  ${If} ${FileExists} "$PROGRAMFILES\Microsoft\Edge\Application\msedge.exe"
    StrCpy $EdgeFound 1
  ${EndIf}

  ReadRegStr $0 HKCU "Software\Microsoft\Windows\CurrentVersion\App Paths\brave.exe" ""
  ${If} $0 != ""
    StrCpy $BraveFound 1
  ${EndIf}
  ReadRegStr $0 HKLM "Software\Microsoft\Windows\CurrentVersion\App Paths\brave.exe" ""
  ${If} $0 != ""
    StrCpy $BraveFound 1
  ${EndIf}
  ${If} ${FileExists} "$LOCALAPPDATA\BraveSoftware\Brave-Browser\Application\brave.exe"
    StrCpy $BraveFound 1
  ${EndIf}
  ${If} ${FileExists} "$PROGRAMFILES64\BraveSoftware\Brave-Browser\Application\brave.exe"
    StrCpy $BraveFound 1
  ${EndIf}
  ${If} ${FileExists} "$PROGRAMFILES\BraveSoftware\Brave-Browser\Application\brave.exe"
    StrCpy $BraveFound 1
  ${EndIf}

  ReadRegStr $0 HKCU "Software\Microsoft\Windows\CurrentVersion\App Paths\vivaldi.exe" ""
  ${If} $0 != ""
    StrCpy $VivaldiFound 1
  ${EndIf}
  ReadRegStr $0 HKLM "Software\Microsoft\Windows\CurrentVersion\App Paths\vivaldi.exe" ""
  ${If} $0 != ""
    StrCpy $VivaldiFound 1
  ${EndIf}
  ${If} ${FileExists} "$LOCALAPPDATA\Vivaldi\Application\vivaldi.exe"
    StrCpy $VivaldiFound 1
  ${EndIf}
  ${If} ${FileExists} "$PROGRAMFILES64\Vivaldi\Application\vivaldi.exe"
    StrCpy $VivaldiFound 1
  ${EndIf}
  ${If} ${FileExists} "$PROGRAMFILES\Vivaldi\Application\vivaldi.exe"
    StrCpy $VivaldiFound 1
  ${EndIf}

  ReadRegStr $0 HKCU "Software\Microsoft\Windows\CurrentVersion\App Paths\opera.exe" ""
  ${If} $0 != ""
    StrCpy $OperaFound 1
  ${EndIf}
  ReadRegStr $0 HKLM "Software\Microsoft\Windows\CurrentVersion\App Paths\opera.exe" ""
  ${If} $0 != ""
    StrCpy $OperaFound 1
  ${EndIf}
  ${If} ${FileExists} "$LOCALAPPDATA\Programs\Opera\opera.exe"
    StrCpy $OperaFound 1
  ${EndIf}
  ${If} ${FileExists} "$LOCALAPPDATA\Programs\Opera GX\opera.exe"
    StrCpy $OperaFound 1
  ${EndIf}
  ${If} ${FileExists} "$PROGRAMFILES64\Opera\opera.exe"
    StrCpy $OperaFound 1
  ${EndIf}
  ${If} ${FileExists} "$PROGRAMFILES\Opera\opera.exe"
    StrCpy $OperaFound 1
  ${EndIf}
FunctionEnd

; --- Politica ExtensionInstallForcelist --------------------------------
; Entrada: $PolicyKey = chave de politica do navegador (sem a parte
; ExtensionInstallForcelist), $SlotName = nome do valor onde guardar
; o numero usado, na nossa chave de controle.
; Nao apaga nem sobrescreve entradas de outros programas: procura a
; nossa entrada; se nao achar, usa o primeiro numero livre.
Function InstallPolicy
  Push $R0
  Push $R1
  Push $R2
  StrCpy $R2 ""

  ; Primeira passada: a nossa entrada ja existe?
  ${For} $R0 1 200
    ClearErrors
    ReadRegStr $R1 HKCU "$PolicyKey\ExtensionInstallForcelist" "$R0"
    ${IfNot} ${Errors}
      ${If} $R1 == "${EXT_ENTRY}"
        StrCpy $R2 $R0
        ${ExitFor}
      ${EndIf}
    ${EndIf}
  ${Next}

  ; Segunda passada: primeiro numero livre.
  ${If} $R2 == ""
    ${For} $R0 1 200
      ClearErrors
      ReadRegStr $R1 HKCU "$PolicyKey\ExtensionInstallForcelist" "$R0"
      ${If} ${Errors}
        StrCpy $R2 $R0
        ${ExitFor}
      ${EndIf}
    ${Next}
  ${EndIf}

  ${If} $R2 == ""
    DetailPrint "Sem espaco livre na lista de extensoes forcadas de $PolicyKey."
  ${Else}
    WriteRegStr HKCU "$PolicyKey\ExtensionInstallForcelist" "$R2" "${EXT_ENTRY}"
    WriteRegStr HKCU "${STORE_KEY}" "$SlotName" "$R2"
    DetailPrint "Extensao registrada em $PolicyKey (posicao $R2)."
  ${EndIf}

  Pop $R2
  Pop $R1
  Pop $R0
FunctionEnd

; Remove so os valores cujo conteudo e exatamente a nossa entrada.
Function un.RemovePolicy
  Push $R0
  Push $R1
  ${For} $R0 1 200
    ClearErrors
    ReadRegStr $R1 HKCU "$PolicyKey\ExtensionInstallForcelist" "$R0"
    ${IfNot} ${Errors}
      ${If} $R1 == "${EXT_ENTRY}"
        DeleteRegValue HKCU "$PolicyKey\ExtensionInstallForcelist" "$R0"
        DetailPrint "Extensao removida de $PolicyKey (posicao $R0)."
      ${EndIf}
    ${EndIf}
  ${Next}
  Pop $R1
  Pop $R0
FunctionEnd

; --- Secoes --------------------------------------------------------------
Section "-Base"
  SetOutPath "$INSTDIR"
  WriteUninstaller "$INSTDIR\Desinstalar.exe"

  WriteRegStr HKCU "${UNINSTALL_KEY}" "DisplayName" "VavaDaily - Extensao"
  WriteRegStr HKCU "${UNINSTALL_KEY}" "DisplayVersion" "${APP_VERSION}"
  WriteRegStr HKCU "${UNINSTALL_KEY}" "Publisher" "VavaDaily"
  WriteRegStr HKCU "${UNINSTALL_KEY}" "UninstallString" '"$INSTDIR\Desinstalar.exe"'
  WriteRegStr HKCU "${UNINSTALL_KEY}" "DisplayIcon" "$INSTDIR\Desinstalar.exe"
  WriteRegDWORD HKCU "${UNINSTALL_KEY}" "NoModify" 1
  WriteRegDWORD HKCU "${UNINSTALL_KEY}" "NoRepair" 1
  WriteRegDWORD HKCU "${UNINSTALL_KEY}" "EstimatedSize" 300

  WriteRegStr HKCU "${STORE_KEY}" "Version" "${APP_VERSION}"
  WriteRegStr HKCU "${STORE_KEY}" "ExtensionId" "${EXT_ID}"
  WriteRegStr HKCU "${STORE_KEY}" "DefaultBrowser" "$DefaultCode"
  WriteRegStr HKCU "${STORE_KEY}" "DefaultProgId" "$DefaultProgId"
SectionEnd

Section "Instalar no meu navegador padrao" SecDefault
  ${If} $DefaultCode == "chrome"
    StrCpy $PolicyKey "Software\Policies\Google\Chrome"
    StrCpy $SlotName "ChromeSlot"
    Call InstallPolicy
  ${ElseIf} $DefaultCode == "edge"
    StrCpy $PolicyKey "Software\Policies\Microsoft\Edge"
    StrCpy $SlotName "EdgeSlot"
    Call InstallPolicy
  ${ElseIf} $DefaultCode == "brave"
    StrCpy $PolicyKey "Software\Policies\BraveSoftware\Brave"
    StrCpy $SlotName "BraveSlot"
    Call InstallPolicy
  ${ElseIf} $DefaultCode == "vivaldi"
    StrCpy $PolicyKey "Software\Policies\Vivaldi"
    StrCpy $SlotName "VivaldiSlot"
    Call InstallPolicy
  ${ElseIf} $DefaultCode == "firefox"
    StrCpy $GuideFirefox 1
    DetailPrint "Teu navegador padrao e o Firefox: ele nao recebe extensao por este instalador. No fim abrimos a pagina com o passo a passo do Firefox."
  ${ElseIf} $DefaultCode == "opera"
    StrCpy $GuideManual 1
    DetailPrint "Teu navegador padrao e o Opera: ele nao aceita extensao forcada fora da loja dele. No fim abrimos a pagina com a instalacao manual."
  ${Else}
    DetailPrint "Nao deu pra identificar teu navegador padrao. Marca um navegador da lista pra instalar."
  ${EndIf}
SectionEnd

Section "Google Chrome" SecChrome
  StrCpy $PolicyKey "Software\Policies\Google\Chrome"
  StrCpy $SlotName "ChromeSlot"
  Call InstallPolicy
SectionEnd

Section "Microsoft Edge" SecEdge
  StrCpy $PolicyKey "Software\Policies\Microsoft\Edge"
  StrCpy $SlotName "EdgeSlot"
  Call InstallPolicy
SectionEnd

Section "Brave" SecBrave
  StrCpy $PolicyKey "Software\Policies\BraveSoftware\Brave"
  StrCpy $SlotName "BraveSlot"
  Call InstallPolicy
SectionEnd

Section "Vivaldi" SecVivaldi
  StrCpy $PolicyKey "Software\Policies\Vivaldi"
  StrCpy $SlotName "VivaldiSlot"
  Call InstallPolicy
SectionEnd

Section "Opera (instalacao manual)" SecOpera
  StrCpy $GuideManual 1
  DetailPrint "Opera: a instalacao e manual. No fim abrimos a pagina com o passo a passo."
SectionEnd

!insertmacro MUI_FUNCTION_DESCRIPTION_BEGIN
  !insertmacro MUI_DESCRIPTION_TEXT ${SecDefault} "Instala a extensao no navegador que o Windows usa por padrao neste computador."
  !insertmacro MUI_DESCRIPTION_TEXT ${SecChrome} "Instala a extensao no Google Chrome."
  !insertmacro MUI_DESCRIPTION_TEXT ${SecEdge} "Instala a extensao no Microsoft Edge."
  !insertmacro MUI_DESCRIPTION_TEXT ${SecBrave} "Instala a extensao no Brave."
  !insertmacro MUI_DESCRIPTION_TEXT ${SecVivaldi} "Instala a extensao no Vivaldi."
  !insertmacro MUI_DESCRIPTION_TEXT ${SecOpera} "O Opera nao aceita extensao forcada fora da loja dele. Esta opcao abre o passo a passo manual no fim."
!insertmacro MUI_FUNCTION_DESCRIPTION_END

Function .onInit
  SetRegView 64
  StrCpy $GuideFirefox 0
  StrCpy $GuideManual 0
  Call DetectDefaultBrowser
  Call DetectBrowsers
  SectionSetText ${SecDefault} "Instalar no meu navegador padrao ($DefaultName)"
  ; Padrao desconhecido: a opcao nao faz nada, comeca desmarcada.
  ${If} $DefaultCode == "unknown"
    SectionSetFlags ${SecDefault} 0
  ${EndIf}
  ; Navegador nao detectado comeca desmarcado, mas continua
  ; disponivel pra marcar na mao.
  ${If} $ChromeFound == 0
    SectionSetFlags ${SecChrome} 0
  ${EndIf}
  ${If} $EdgeFound == 0
    SectionSetFlags ${SecEdge} 0
  ${EndIf}
  ${If} $BraveFound == 0
    SectionSetFlags ${SecBrave} 0
  ${EndIf}
  ${If} $VivaldiFound == 0
    SectionSetFlags ${SecVivaldi} 0
  ${EndIf}
  ${If} $OperaFound == 0
    SectionSetFlags ${SecOpera} 0
  ${EndIf}
FunctionEnd

; --- Desinstalador --------------------------------------------------------
Function un.onInit
  SetRegView 64
FunctionEnd

Section "Uninstall"
  StrCpy $PolicyKey "Software\Policies\Google\Chrome"
  Call un.RemovePolicy
  StrCpy $PolicyKey "Software\Policies\Microsoft\Edge"
  Call un.RemovePolicy
  StrCpy $PolicyKey "Software\Policies\BraveSoftware\Brave"
  Call un.RemovePolicy
  StrCpy $PolicyKey "Software\Policies\Vivaldi"
  Call un.RemovePolicy

  DeleteRegKey HKCU "${STORE_KEY}"
  DeleteRegKey HKCU "${UNINSTALL_KEY}"

  Delete "$INSTDIR\Desinstalar.exe"
  RMDir "$INSTDIR"

  DetailPrint "Extensao removida. Fecha e abre o navegador pra ela sumir de vez."
SectionEnd
