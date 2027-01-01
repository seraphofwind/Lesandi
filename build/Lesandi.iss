; Makes the installer. Run build.py, which prepares the folder "stage" first and says which edition it is.
#define Version "1.0.0"
[Setup]
AppId={{7C0E3B52-5B0B-4E0E-9C7B-1E5A4D1F0A77}
AppName=Lesandi
AppVersion={#Version}
AppPublisher=seraphofwind
AppPublisherURL=https://github.com/seraphofwind/Lesandi
DefaultDirName={localappdata}\Programs\Lesandi
PrivilegesRequired=lowest
ArchitecturesAllowed=x64compatible
ArchitecturesInstallIn64BitMode=x64compatible
MinVersion=10.0.17763
DisableProgramGroupPage=yes
DisableDirPage=no
AppMutex=Lesandi.App
SetupIconFile=..\app\icon.ico
UninstallDisplayIcon={app}\Lesandi.exe
OutputDir=..\dist
OutputBaseFilename=Lesandi-Setup
Compression=lzma2/max
SolidCompression=yes
LZMAUseSeparateProcess=yes
LZMANumBlockThreads=4
WizardStyle=modern
ShowLanguageDialog=yes
LanguageDetectionMethod=none
UsePreviousLanguage=yes
VersionInfoVersion={#Version}

[Languages]
Name: "is"; MessagesFile: "languages\Icelandic.isl"
Name: "nb"; MessagesFile: "compiler:Languages\Norwegian.isl"
Name: "fi"; MessagesFile: "compiler:Languages\Finnish.isl"
Name: "zh"; MessagesFile: "languages\ChineseSimplified.isl"
Name: "en"; MessagesFile: "compiler:Default.isl"

[Messages]
is.SelectDirLabel3=Lesandi, raddirnar og bókasafnið þitt verða geymd í þessari möppu. Raddirnar geta þurft allt að 20 GB við uppsetningu, svo veldu disk með nægu plássi.
nb.SelectDirLabel3=Lesandi, stemmene og biblioteket ditt lagres i denne mappen. Stemmene kan trenge opptil 20 GB under installasjonen, så velg en disk med nok plass.
fi.SelectDirLabel3=Lesandi, äänet ja kirjastosi säilytetään tässä kansiossa. Äänet voivat tarvita asennuksen aikana jopa 20 Gt, joten valitse levy, jolla on tarpeeksi tilaa.
zh.SelectDirLabel3=Lesandi、语音和你的书库都会保存在此文件夹中。安装语音时最多可能需要 20 GB，请选择空间充足的磁盘。
en.SelectDirLabel3=Lesandi, its voices and your library will be kept in this folder. Voices can need up to 20 GB while they install, so pick a disk with enough space.

[CustomMessages]
is.Desktop=Setja Lesanda á skjáborðið
nb.Desktop=Legg Lesandi på skrivebordet
fi.Desktop=Lisää Lesandi työpöydälle
zh.Desktop=在桌面上创建 Lesandi 快捷方式
en.Desktop=Put Lesandi on the desktop
is.OpenIt=Opna Lesanda
nb.OpenIt=Åpne Lesandi
fi.OpenIt=Avaa Lesandi
zh.OpenIt=打开 Lesandi
en.OpenIt=Open Lesandi
is.Used=Mappan sem þú valdir inniheldur þegar aðrar skrár. Farðu til baka og veldu tóma eða nýja möppu.
nb.Used=Mappen du valgte, inneholder allerede andre filer. Gå tilbake og velg en tom eller ny mappe.
fi.Used=Valitsemassasi kansiossa on jo muita tiedostoja. Palaa takaisin ja valitse tyhjä tai uusi kansio.
zh.Used=所选文件夹中已有其他文件。请返回并选择空文件夹或新文件夹。
en.Used=The folder you chose already has other files in it. Go back and choose an empty or new folder.
is.NeedsView=Lesandi þarf Microsoft Edge WebView2 til að sýna gluggann sinn, en það fannst ekki á þessari tölvu. Þú getur sótt það ókeypis frá Microsoft: leitaðu að „WebView2 Runtime“.
nb.NeedsView=Lesandi trenger Microsoft Edge WebView2 for å vise vinduet sitt, men det ble ikke funnet på denne datamaskinen. Du kan hente det gratis fra Microsoft: søk etter «WebView2 Runtime».
fi.NeedsView=Lesandi tarvitsee Microsoft Edge WebView2:n ikkunansa näyttämiseen, mutta sitä ei löytynyt tästä tietokoneesta. Saat sen ilmaiseksi Microsoftilta: hae sanoilla ”WebView2 Runtime”.
zh.NeedsView=Lesandi 需要 Microsoft Edge WebView2 才能显示窗口，但此电脑上未找到。可从 Microsoft 免费获取：搜索“WebView2 Runtime”。
en.NeedsView=Lesandi needs Microsoft Edge WebView2 to show its window, but it was not found on this computer. You can get it free from Microsoft: search for "WebView2 Runtime".
is.DeleteBooks=Viltu líka eyða bókasafninu: stöðum í bókum, yfirstrikunum, glósum og undirbúnu hljóði?%n%nBókaskrárnar þínar utan Lesanda eru aldrei snertar.
nb.DeleteBooks=Vil du også slette biblioteket ditt: steder i bøker, uthevinger, notater og klargjort lyd?%n%nDine egne bokfiler utenfor Lesandi røres aldri.
fi.DeleteBooks=Poistetaanko myös kirjastosi: lukukohdat, korostukset, muistiinpanot ja valmisteltu ääni?%n%nOmiin kirjatiedostoihisi Lesandin ulkopuolella ei kosketa.
zh.DeleteBooks=是否同时删除你的书库：阅读位置、高亮、笔记和已生成的语音？%n%nLesandi 之外的图书文件不会受到影响。
en.DeleteBooks=Also delete your library: places in books, highlights, notes and prepared audio?%n%nYour own book files outside Lesandi are never touched.

[Tasks]
Name: desktop; Description: "{cm:Desktop}"

[InstallDelete]
Type: filesandordirs; Name: "{app}\python"
Type: filesandordirs; Name: "{app}\app"
#if Edition == "full"
Type: filesandordirs; Name: "{app}\engine\cpu"
#endif

[Files]
Source: "..\dist\stage\*"; DestDir: "{app}"; Flags: recursesubdirs createallsubdirs ignoreversion

[Icons]
Name: "{autoprograms}\Lesandi"; Filename: "{app}\Lesandi.exe"
Name: "{autodesktop}\Lesandi"; Filename: "{app}\Lesandi.exe"; Tasks: desktop

[Run]
Filename: "{app}\Lesandi.exe"; Description: "{cm:OpenIt}"; Flags: nowait postinstall skipifsilent

[UninstallDelete]
Type: filesandordirs; Name: "{app}\python"
Type: filesandordirs; Name: "{app}\app"
Type: filesandordirs; Name: "{app}\engine"
Type: filesandordirs; Name: "{app}\models"
Type: filesandordirs; Name: "{app}\downloads"

[Code]
// Install and uninstall replace whole folders, so never install over a folder that holds something else.
function PrepareToInstall(var NeedsRestart: Boolean): String;
var F: TFindRec;
begin
  Result := '';
  if not FileExists(ExpandConstant('{app}\unins000.exe')) and FindFirst(ExpandConstant('{app}\*'), F) then begin
    repeat
      if (F.Name <> '.') and (F.Name <> '..') and (CompareText(F.Name, 'data') <> 0) then Result := CustomMessage('Used');
    until not FindNext(F);
    FindClose(F);
  end;
end;

function HasWebView(): Boolean;
var V: String;
begin
  Result := RegQueryStringValue(HKLM32, 'SOFTWARE\Microsoft\EdgeUpdate\Clients\{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}', 'pv', V)
         or RegQueryStringValue(HKCU, 'Software\Microsoft\EdgeUpdate\Clients\{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}', 'pv', V);
end;

procedure CurStepChanged(CurStep: TSetupStep);
begin
  if (CurStep = ssPostInstall) and not HasWebView() then
    SuppressibleMsgBox(CustomMessage('NeedsView'), mbInformation, MB_OK, IDOK);
end;

procedure CurUninstallStepChanged(CurUninstallStep: TUninstallStep);
begin
  if (CurUninstallStep = usPostUninstall) and DirExists(ExpandConstant('{app}\data')) then
    if SuppressibleMsgBox(CustomMessage('DeleteBooks'), mbConfirmation, MB_YESNO or MB_DEFBUTTON2, IDNO) = IDYES then begin
      DelTree(ExpandConstant('{app}\data'), True, True, True);
      RemoveDir(ExpandConstant('{app}'));
    end;
end;
