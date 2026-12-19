; VavaDaily - Instalador da extensao (Windows, por usuario, sem admin)
;
; Instala a extensao do VavaDaily no navegador padrao e/ou no Chrome,
; Edge, Brave, Opera e Vivaldi usando a politica oficial
; ExtensionInstallForcelist (HKCU). O navegador baixa o CRX assinado
; do site e mantem a extensao atualizada via updates.xml. Sem modo
; desenvolvedor, sem loja.
;
; v1.0.1: deteccao ampla (instalacao por usuario e por maquina,
; App Paths, chaves de desinstalacao e atalhos), opcoes sempre
; visiveis com detectados pre-marcados, opcao de navegador padrao,
; escrita com conferencia (rele o registro) e relatorio final por
; navegador + arquivo de log.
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
!define APP_VERSION "1.0.1"
!define EXT_ID "gncodoclifmboofloolilbboffcpcfjn"
!define UPDATE_URL "https://vavadaily.vercel.app/downloads/updates.xml"
!define EXT_ENTRY "${EXT_ID};${UPDATE_URL}"
!define SITE_URL "https://vavadaily.vercel.app/extensao"
!define UNINSTALL_KEY "Software\Microsoft\Windows\CurrentVersion\Uninstall\VavaDailyExtensao"
!define STORE_KEY "Software\VavaDaily\ExtensaoInstalador"
!define UNINSTALL_ROOT "Software\Microsoft\Windows\CurrentVersion\Uninstall"
!define APP_PATHS_ROOT "Software\Microsoft\Windows\CurrentVersion\App Paths"

Name "${APP_NAME}"
OutFile "..\dist\VavaDaily-Instalador-Extensao.exe"
InstallDir "$LOCALAPPDATA\VavaDailyExtensao"
BrandingText "VavaDaily"

!define MUI_ICON "icon.ico"
!define MUI_UNICON "icon.ico"
!define MUI_ABORTWARNING

VIProductVersion "1.0.1.0"
VIAddVersionKey "ProductName" "VavaDaily - Instalador da extensao"
VIAddVersionKey "FileDescription" "Instala a extensao do VavaDaily no navegador"
VIAddVersionKey "FileVersion" "1.0.1.0"
VIAddVersionKey "ProductVersion" "1.0.1.0"
VIAddVersionKey "CompanyName" "VavaDaily"
VIAddVersionKey "LegalCopyright" "Ferramenta nao oficial, sem afiliacao com a Riot Games"

; --- Textos das paginas ---------------------------------------------
!define MUI_WELCOMEPAGE_TITLE "Extensao do VavaDaily no teu navegador"
!define MUI_WELCOMEPAGE_TEXT "Este instalador coloca a extensao do VavaDaily no teu navegador padrao, no Chrome, no Edge, no Brave, no Opera ou no Vivaldi, sem modo desenvolvedor e sem loja de extensoes.$\r$\n$\r$\nEle usa o mecanismo oficial de politicas do navegador, o mesmo que empresas usam pra instalar extensoes. Por isso o navegador pode marcar a extensao como instalada por politica, com um icone de organizacao. E normal neste metodo.$\r$\n$\r$\nNo fim, o instalador confere o registro e mostra o resultado navegador por navegador. Pra remover depois, usa o desinstalador em Configuracoes, em Aplicativos instalados. Nada alem da extensao e alterado."

!define MUI_COMPONENTSPAGE_TEXT_TOP "Escolhe onde instalar a extensao. A primeira opcao e o teu navegador padrao. Os navegadores detectados neste computador ja vem marcados; se algum nao foi detectado, marca na mao que funciona do mesmo jeito."

!define MUI_FINISHPAGE_TITLE "Resultado da instalacao"
!define MUI_FINISHPAGE_TEXT "Instalacao concluida. Se o navegador estiver aberto, fecha e abre de novo pra extensao aparecer. Depois e so entrar no VavaDaily e tocar em Entrar com a Riot: o login cai direto na tua loja.$\r$\n$\r$\nDetalhes da instalacao ficaram em $INSTDIR\instalacao.log. Pra remover um dia: Configuracoes, Aplicativos instalados, VavaDaily - Extensao."
!define MUI_PAGE_CUSTOMFUNCTION_SHOW FinishShow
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
Var OperaFound
Var VivaldiFound
Var DefaultProgId
Var DefaultKind
Var DefaultName
Var PolicyKey
Var SlotName
Var PolicyOk
Var PolicySlot
Var FirefoxGuide
Var ResultSummary
Var LogHandle
Var ProgDataDir

Function OpenSite
  ExecShell "open" "${SITE_URL}"
FunctionEnd

; Monta o texto da tela final com o resumo por navegador.
Function FinishShow
  Push $0
  StrCpy $0 "Resultado por navegador:$\r$\n$ResultSummary$\r$\nSe o navegador estiver aberto, fecha e abre de novo pra extensao aparecer. Depois e so entrar no VavaDaily e tocar em Entrar com a Riot: o login cai direto na tua loja.$\r$\n$\r$\nDetalhes da instalacao ficaram em $INSTDIR\instalacao.log. Pra remover um dia: Configuracoes, Aplicativos instalados, VavaDaily - Extensao."
  SendMessage $mui.FinishPage.Text 0x000C 0 "STR:$0"
  Pop $0
FunctionEnd

Function LogLine
  ; Entrada: $0 = texto
  ${If} $LogHandle != ""
    FileWrite $LogHandle "$0$\r$\n"
  ${EndIf}
FunctionEnd

; --- Deteccao de navegadores ------------------------------------------
; Procura um navegador por: arquivo executavel (usuario e maquina),
; App Paths (HKCU e HKLM, visoes 64 e 32), chave de desinstalacao
; conhecida (HKCU e HKLM) e atalho no Menu Iniciar.
; Entradas: $R7 = nome do exe (ex.: brave.exe), $R8 = nome da chave de
; desinstalacao (ex.: Brave). Saida: $R9 = 1 se achou App Paths ou
; desinstalacao. Os arquivos sao checados em cada navegador.
Function DetectByRegistry
  StrCpy $R9 0
  SetRegView 64
  ReadRegStr $0 HKCU "${APP_PATHS_ROOT}\$R7" ""
  ${If} $0 != ""
    StrCpy $R9 1
  ${EndIf}
  ReadRegStr $0 HKLM "${APP_PATHS_ROOT}\$R7" ""
  ${If} $0 != ""
    StrCpy $R9 1
  ${EndIf}
  ReadRegStr $0 HKCU "${UNINSTALL_ROOT}\$R8" "DisplayName"
  ${If} $0 != ""
    StrCpy $R9 1
  ${EndIf}
  ReadRegStr $0 HKLM "${UNINSTALL_ROOT}\$R8" "DisplayName"
  ${If} $0 != ""
    StrCpy $R9 1
  ${EndIf}
  SetRegView 32
  ReadRegStr $0 HKCU "${APP_PATHS_ROOT}\$R7" ""
  ${If} $0 != ""
    StrCpy $R9 1
  ${EndIf}
  ReadRegStr $0 HKLM "${APP_PATHS_ROOT}\$R7" ""
  ${If} $0 != ""
    StrCpy $R9 1
  ${EndIf}
  ReadRegStr $0 HKCU "${UNINSTALL_ROOT}\$R8" "DisplayName"
  ${If} $0 != ""
    StrCpy $R9 1
  ${EndIf}
  ReadRegStr $0 HKLM "${UNINSTALL_ROOT}\$R8" "DisplayName"
  ${If} $0 != ""
    StrCpy $R9 1
  ${EndIf}
  SetRegView 64
FunctionEnd

Function DetectBrowsers
  StrCpy $ChromeFound 0
  StrCpy $EdgeFound 0
  StrCpy $BraveFound 0
  StrCpy $OperaFound 0
  StrCpy $VivaldiFound 0
  ReadEnvStr $ProgDataDir "PROGRAMDATA"

  ; Chrome
  StrCpy $R7 "chrome.exe"
  StrCpy $R8 "Google Chrome"
  Call DetectByRegistry
  ${If} $R9 == 1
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
  ${If} ${FileExists} "$APPDATA\Microsoft\Windows\Start Menu\Programs\Google Chrome.lnk"
    StrCpy $ChromeFound 1
  ${EndIf}
  ${If} ${FileExists} "$ProgDataDir\Microsoft\Windows\Start Menu\Programs\Google Chrome.lnk"
    StrCpy $ChromeFound 1
  ${EndIf}

  ; Edge
  StrCpy $R7 "msedge.exe"
  StrCpy $R8 "Microsoft Edge"
  Call DetectByRegistry
  ${If} $R9 == 1
    StrCpy $EdgeFound 1
  ${EndIf}
  ${If} ${FileExists} "$PROGRAMFILES64\Microsoft\Edge\Application\msedge.exe"
    StrCpy $EdgeFound 1
  ${EndIf}
  ${If} ${FileExists} "$PROGRAMFILES\Microsoft\Edge\Application\msedge.exe"
    StrCpy $EdgeFound 1
  ${EndIf}
  ${If} ${FileExists} "$LOCALAPPDATA\Microsoft\Edge\Application\msedge.exe"
    StrCpy $EdgeFound 1
  ${EndIf}
  ${If} ${FileExists} "$APPDATA\Microsoft\Windows\Start Menu\Programs\Microsoft Edge.lnk"
    StrCpy $EdgeFound 1
  ${EndIf}
  ${If} ${FileExists} "$ProgDataDir\Microsoft\Windows\Start Menu\Programs\Microsoft Edge.lnk"
    StrCpy $EdgeFound 1
  ${EndIf}

  ; Brave (instalacao padrao e por usuario, em LOCALAPPDATA)
  StrCpy $R7 "brave.exe"
  StrCpy $R8 "Brave"
  Call DetectByRegistry
  ${If} $R9 == 1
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
  ${If} ${FileExists} "$APPDATA\Microsoft\Windows\Start Menu\Programs\Brave.lnk"
    StrCpy $BraveFound 1
  ${EndIf}
  ${If} ${FileExists} "$ProgDataDir\Microsoft\Windows\Start Menu\Programs\Brave.lnk"
    StrCpy $BraveFound 1
  ${EndIf}

  ; Opera e Opera GX
  StrCpy $R7 "opera.exe"
  StrCpy $R8 "Opera Stable"
  Call DetectByRegistry
  ${If} $R9 == 1
    StrCpy $OperaFound 1
  ${EndIf}
  StrCpy $R8 "Opera GX Stable"
  Call DetectByRegistry
  ${If} $R9 == 1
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
  ${If} ${FileExists} "$APPDATA\Microsoft\Windows\Start Menu\Programs\Opera Browser.lnk"
    StrCpy $OperaFound 1
  ${EndIf}
  ${If} ${FileExists} "$APPDATA\Microsoft\Windows\Start Menu\Programs\Opera GX Browser.lnk"
    StrCpy $OperaFound 1
  ${EndIf}

  ; Vivaldi
  StrCpy $R7 "vivaldi.exe"
  StrCpy $R8 "Vivaldi"
  Call DetectByRegistry
  ${If} $R9 == 1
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
  ${If} ${FileExists} "$APPDATA\Microsoft\Windows\Start Menu\Programs\Vivaldi.lnk"
    StrCpy $VivaldiFound 1
  ${EndIf}
  ${If} ${FileExists} "$ProgDataDir\Microsoft\Windows\Start Menu\Programs\Vivaldi.lnk"
    StrCpy $VivaldiFound 1
  ${EndIf}
FunctionEnd

; --- Navegador padrao ---------------------------------------------------
Function DetectDefaultBrowser
  StrCpy $DefaultKind "desconhecido"
  StrCpy $DefaultName "nao identificado"
  SetRegView 64
  ReadRegStr $DefaultProgId HKCU "Software\Microsoft\Windows\Shell\Associations\UrlAssociations\http\UserChoice" "ProgId"
  StrCpy $0 $DefaultProgId 5
  ${If} $0 == "Chrom"
    StrCpy $DefaultKind "chrome"
    StrCpy $DefaultName "Google Chrome"
  ${ElseIf} $0 == "MSEdg"
    StrCpy $DefaultKind "edge"
    StrCpy $DefaultName "Microsoft Edge"
  ${ElseIf} $0 == "Brave"
    StrCpy $DefaultKind "brave"
    StrCpy $DefaultName "Brave"
  ${ElseIf} $0 == "Opera"
    StrCpy $DefaultKind "opera"
    StrCpy $DefaultName "Opera"
  ${ElseIf} $0 == "Vival"
    StrCpy $DefaultKind "vivaldi"
    StrCpy $DefaultName "Vivaldi"
  ${ElseIf} $0 == "Firef"
    StrCpy $DefaultKind "firefox"
    StrCpy $DefaultName "Firefox"
  ${EndIf}
FunctionEnd

; --- Politica ExtensionInstallForcelist --------------------------------
; Entrada: $PolicyKey = chave de politica do navegador (sem a parte
; ExtensionInstallForcelist), $SlotName = nome do valor onde guardar
; o numero usado, na nossa chave de controle.
; Saida: $PolicyOk = 1 se a entrada foi gravada e conferida,
; $PolicySlot = posicao usada.
; Nao apaga nem sobrescreve entradas de outros programas: procura a
; nossa entrada; se nao achar, usa o primeiro numero livre.
Function InstallPolicy
  Push $R0
  Push $R1
  Push $R2
  StrCpy $R2 ""
  StrCpy $PolicyOk 0
  StrCpy $PolicySlot ""
  SetRegView 64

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
    StrCpy $0 "FALHOU (sem espaco livre): $PolicyKey"
    Call LogLine
  ${Else}
    WriteRegStr HKCU "$PolicyKey\ExtensionInstallForcelist" "$R2" "${EXT_ENTRY}"
    ; Conferencia: rele o valor gravado e compara.
    ClearErrors
    ReadRegStr $R1 HKCU "$PolicyKey\ExtensionInstallForcelist" "$R2"
    ${If} $R1 == "${EXT_ENTRY}"
      StrCpy $PolicyOk 1
      StrCpy $PolicySlot $R2
      WriteRegStr HKCU "${STORE_KEY}" "$SlotName" "$R2"
      DetailPrint "Extensao registrada e conferida em $PolicyKey (posicao $R2)."
      StrCpy $0 "OK (posicao $R2): $PolicyKey\ExtensionInstallForcelist = ${EXT_ENTRY}"
      Call LogLine
    ${Else}
      DetailPrint "Aviso: nao consegui confirmar a gravacao em $PolicyKey."
      StrCpy $0 "FALHOU (conferencia): $PolicyKey posicao $R2 leu '$R1'"
      Call LogLine
    ${EndIf}
  ${EndIf}

  Pop $R2
  Pop $R1
  Pop $R0
FunctionEnd

; Procura a nossa entrada numa chave de politica.
; Entrada: $PolicyKey. Saida: $PolicySlot = posicao ou "" se nao achou.
Function FindPolicyEntry
  Push $R0
  Push $R1
  StrCpy $PolicySlot ""
  SetRegView 64
  ${For} $R0 1 200
    ClearErrors
    ReadRegStr $R1 HKCU "$PolicyKey\ExtensionInstallForcelist" "$R0"
    ${IfNot} ${Errors}
      ${If} $R1 == "${EXT_ENTRY}"
        StrCpy $PolicySlot $R0
        ${ExitFor}
      ${EndIf}
    ${EndIf}
  ${Next}
  Pop $R1
  Pop $R0
FunctionEnd

; Remove so os valores cujo conteudo e exatamente a nossa entrada.
Function un.RemovePolicy
  Push $R0
  Push $R1
  SetRegView 64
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

  FileOpen $LogHandle "$INSTDIR\instalacao.log" w
  StrCpy $0 "VavaDaily - instalador da extensao v${APP_VERSION}"
  Call LogLine
  StrCpy $0 "Navegador padrao (ProgId '$DefaultProgId'): $DefaultName"
  Call LogLine
  StrCpy $0 "Detectados: Chrome=$ChromeFound Edge=$EdgeFound Brave=$BraveFound Opera=$OperaFound Vivaldi=$VivaldiFound"
  Call LogLine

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
SectionEnd

Section "Meu navegador padrao" SecDefault
  ${If} $DefaultKind == "chrome"
    StrCpy $PolicyKey "Software\Policies\Google\Chrome"
    StrCpy $SlotName "ChromeSlot"
    Call InstallPolicy
  ${ElseIf} $DefaultKind == "edge"
    StrCpy $PolicyKey "Software\Policies\Microsoft\Edge"
    StrCpy $SlotName "EdgeSlot"
    Call InstallPolicy
  ${ElseIf} $DefaultKind == "brave"
    StrCpy $PolicyKey "Software\Policies\BraveSoftware\Brave"
    StrCpy $SlotName "BraveSlot"
    Call InstallPolicy
  ${ElseIf} $DefaultKind == "opera"
    StrCpy $PolicyKey "Software\Policies\Opera Software\Opera Stable"
    StrCpy $SlotName "OperaSlot"
    Call InstallPolicy
    StrCpy $PolicyKey "Software\Policies\Opera Software\Opera GX Stable"
    StrCpy $SlotName "OperaGxSlot"
    Call InstallPolicy
  ${ElseIf} $DefaultKind == "vivaldi"
    StrCpy $PolicyKey "Software\Policies\Vivaldi"
    StrCpy $SlotName "VivaldiSlot"
    Call InstallPolicy
  ${ElseIf} $DefaultKind == "firefox"
    StrCpy $FirefoxGuide 1
    DetailPrint "Teu navegador padrao e o Firefox: ele usa outro caminho de instalacao. No fim, abre a pagina da extensao na secao do Firefox."
    StrCpy $0 "Padrao Firefox: instalacao guiada pela pagina /extensao (secao Firefox)."
    Call LogLine
  ${Else}
    DetailPrint "Nao identifiquei teu navegador padrao. Marca o navegador na lista que funciona do mesmo jeito."
    StrCpy $0 "Padrao nao identificado (ProgId '$DefaultProgId')."
    Call LogLine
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

Section "Opera" SecOpera
  StrCpy $PolicyKey "Software\Policies\Opera Software\Opera Stable"
  StrCpy $SlotName "OperaSlot"
  Call InstallPolicy
  StrCpy $PolicyKey "Software\Policies\Opera Software\Opera GX Stable"
  StrCpy $SlotName "OperaGxSlot"
  Call InstallPolicy
SectionEnd

Section "Vivaldi" SecVivaldi
  StrCpy $PolicyKey "Software\Policies\Vivaldi"
  StrCpy $SlotName "VivaldiSlot"
  Call InstallPolicy
SectionEnd

; Verificacao final: rele o registro navegador por navegador e monta
; o resumo da tela final + log.
Section "-Verificacao"
  StrCpy $ResultSummary ""

  ; Chrome
  SectionGetFlags ${SecChrome} $0
  IntOp $1 $0 & 1
  SectionGetFlags ${SecDefault} $2
  IntOp $3 $2 & 1
  StrCpy $PolicyKey "Software\Policies\Google\Chrome"
  Call FindPolicyEntry
  ${If} $PolicySlot != ""
    StrCpy $ResultSummary "$ResultSummary- Google Chrome: configurado e conferido (posicao $PolicySlot).$\r$\n"
  ${ElseIf} $1 == 1
    StrCpy $ResultSummary "$ResultSummary- Google Chrome: FALHOU ao gravar. Tenta de novo ou usa o zip manual na pagina da extensao.$\r$\n"
  ${ElseIf} $3 == 1
  ${AndIf} $DefaultKind == "chrome"
    StrCpy $ResultSummary "$ResultSummary- Google Chrome (padrao): FALHOU ao gravar. Tenta de novo ou usa o zip manual na pagina da extensao.$\r$\n"
  ${EndIf}

  ; Edge
  SectionGetFlags ${SecEdge} $0
  IntOp $1 $0 & 1
  StrCpy $PolicyKey "Software\Policies\Microsoft\Edge"
  Call FindPolicyEntry
  ${If} $PolicySlot != ""
    StrCpy $ResultSummary "$ResultSummary- Microsoft Edge: configurado e conferido (posicao $PolicySlot).$\r$\n"
  ${ElseIf} $1 == 1
    StrCpy $ResultSummary "$ResultSummary- Microsoft Edge: FALHOU ao gravar. Tenta de novo ou usa o zip manual na pagina da extensao.$\r$\n"
  ${ElseIf} $3 == 1
  ${AndIf} $DefaultKind == "edge"
    StrCpy $ResultSummary "$ResultSummary- Microsoft Edge (padrao): FALHOU ao gravar. Tenta de novo ou usa o zip manual na pagina da extensao.$\r$\n"
  ${EndIf}

  ; Brave
  SectionGetFlags ${SecBrave} $0
  IntOp $1 $0 & 1
  StrCpy $PolicyKey "Software\Policies\BraveSoftware\Brave"
  Call FindPolicyEntry
  ${If} $PolicySlot != ""
    StrCpy $ResultSummary "$ResultSummary- Brave: configurado e conferido (posicao $PolicySlot).$\r$\n"
  ${ElseIf} $1 == 1
    StrCpy $ResultSummary "$ResultSummary- Brave: FALHOU ao gravar. Tenta de novo ou usa o zip manual na pagina da extensao.$\r$\n"
  ${ElseIf} $3 == 1
  ${AndIf} $DefaultKind == "brave"
    StrCpy $ResultSummary "$ResultSummary- Brave (padrao): FALHOU ao gravar. Tenta de novo ou usa o zip manual na pagina da extensao.$\r$\n"
  ${EndIf}

  ; Opera
  SectionGetFlags ${SecOpera} $0
  IntOp $1 $0 & 1
  StrCpy $PolicyKey "Software\Policies\Opera Software\Opera Stable"
  Call FindPolicyEntry
  StrCpy $4 $PolicySlot
  StrCpy $PolicyKey "Software\Policies\Opera Software\Opera GX Stable"
  Call FindPolicyEntry
  ${If} $4 != ""
  ${OrIf} $PolicySlot != ""
    StrCpy $ResultSummary "$ResultSummary- Opera: configurado e conferido.$\r$\n"
  ${ElseIf} $1 == 1
    StrCpy $ResultSummary "$ResultSummary- Opera: FALHOU ao gravar. Tenta de novo ou usa o zip manual na pagina da extensao.$\r$\n"
  ${ElseIf} $3 == 1
  ${AndIf} $DefaultKind == "opera"
    StrCpy $ResultSummary "$ResultSummary- Opera (padrao): FALHOU ao gravar. Tenta de novo ou usa o zip manual na pagina da extensao.$\r$\n"
  ${EndIf}

  ; Vivaldi
  SectionGetFlags ${SecVivaldi} $0
  IntOp $1 $0 & 1
  StrCpy $PolicyKey "Software\Policies\Vivaldi"
  Call FindPolicyEntry
  ${If} $PolicySlot != ""
    StrCpy $ResultSummary "$ResultSummary- Vivaldi: configurado e conferido (posicao $PolicySlot).$\r$\n"
  ${ElseIf} $1 == 1
    StrCpy $ResultSummary "$ResultSummary- Vivaldi: FALHOU ao gravar. Tenta de novo ou usa o zip manual na pagina da extensao.$\r$\n"
  ${ElseIf} $3 == 1
  ${AndIf} $DefaultKind == "vivaldi"
    StrCpy $ResultSummary "$ResultSummary- Vivaldi (padrao): FALHOU ao gravar. Tenta de novo ou usa o zip manual na pagina da extensao.$\r$\n"
  ${EndIf}

  ${If} $FirefoxGuide == 1
    StrCpy $ResultSummary "$ResultSummary- Firefox (padrao): usa o caminho proprio dele. Abre a pagina da extensao e segue a secao do Firefox.$\r$\n"
  ${EndIf}

  ${If} $ResultSummary == ""
    StrCpy $ResultSummary "- Nenhum navegador foi selecionado. Roda o instalador de novo e marca o teu navegador.$\r$\n"
  ${EndIf}

  StrCpy $0 "Resumo: $ResultSummary"
  Call LogLine
  ${If} $LogHandle != ""
    FileClose $LogHandle
    StrCpy $LogHandle ""
  ${EndIf}
  DetailPrint "Verificacao concluida. Fecha e abre o navegador pra extensao aparecer."
SectionEnd

!insertmacro MUI_FUNCTION_DESCRIPTION_BEGIN
  !insertmacro MUI_DESCRIPTION_TEXT ${SecDefault} "Instala a extensao no teu navegador padrao."
  !insertmacro MUI_DESCRIPTION_TEXT ${SecChrome} "Instala a extensao no Google Chrome."
  !insertmacro MUI_DESCRIPTION_TEXT ${SecEdge} "Instala a extensao no Microsoft Edge."
  !insertmacro MUI_DESCRIPTION_TEXT ${SecBrave} "Instala a extensao no Brave."
  !insertmacro MUI_DESCRIPTION_TEXT ${SecOpera} "Instala a extensao no Opera e no Opera GX."
  !insertmacro MUI_DESCRIPTION_TEXT ${SecVivaldi} "Instala a extensao no Vivaldi."
!insertmacro MUI_FUNCTION_DESCRIPTION_END

Function .onInit
  SetRegView 64
  StrCpy $FirefoxGuide 0
  StrCpy $LogHandle ""
  StrCpy $ResultSummary ""
  Call DetectBrowsers
  Call DetectDefaultBrowser

  ; Textos dinamicos: nome do padrao e sufixo de detectado.
  SectionSetText ${SecDefault} "Meu navegador padrao ($DefaultName)"
  ${If} $ChromeFound == 1
    SectionSetText ${SecChrome} "Google Chrome (detectado)"
  ${Else}
    SectionSetFlags ${SecChrome} 0
  ${EndIf}
  ${If} $EdgeFound == 1
    SectionSetText ${SecEdge} "Microsoft Edge (detectado)"
  ${Else}
    SectionSetFlags ${SecEdge} 0
  ${EndIf}
  ${If} $BraveFound == 1
    SectionSetText ${SecBrave} "Brave (detectado)"
  ${Else}
    SectionSetFlags ${SecBrave} 0
  ${EndIf}
  ${If} $OperaFound == 1
    SectionSetText ${SecOpera} "Opera (detectado)"
  ${Else}
    SectionSetFlags ${SecOpera} 0
  ${EndIf}
  ${If} $VivaldiFound == 1
    SectionSetText ${SecVivaldi} "Vivaldi (detectado)"
  ${Else}
    SectionSetFlags ${SecVivaldi} 0
  ${EndIf}

  ; Padrao desconhecido: comeca desmarcado (a pessoa marca o
  ; navegador na lista). Padrao conhecido: pre-marcado.
  ${If} $DefaultKind == "desconhecido"
    SectionSetFlags ${SecDefault} 0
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
  StrCpy $PolicyKey "Software\Policies\Opera Software\Opera Stable"
  Call un.RemovePolicy
  StrCpy $PolicyKey "Software\Policies\Opera Software\Opera GX Stable"
  Call un.RemovePolicy
  StrCpy $PolicyKey "Software\Policies\Vivaldi"
  Call un.RemovePolicy

  DeleteRegKey HKCU "${STORE_KEY}"
  DeleteRegKey HKCU "${UNINSTALL_KEY}"

  Delete "$INSTDIR\instalacao.log"
  Delete "$INSTDIR\Desinstalar.exe"
  RMDir "$INSTDIR"

  DetailPrint "Extensao removida. Fecha e abre o navegador pra ela sumir de vez."
SectionEnd
