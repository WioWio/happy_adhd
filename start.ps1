$root = Split-Path -Parent $MyInvocation.MyCommand.Path
try { $Host.UI.RawUI.WindowTitle = "HappyADHD.Launch" } catch { }
$url = "http://127.0.0.1:8771/"
$profileDir = Join-Path $env:LOCALAPPDATA "HappyADHD\browser"
$windowTitle = "Happy ADHD"
$appId = "HappyADHD.Desktop"
$iconPath = Join-Path $root "happy.ico"
$relaunch = "powershell.exe -NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File `"$root\start.ps1`""

if (-not ("HappyAdhdApp" -as [type])) {
Add-Type @"
using System;
using System.Text;
using System.Runtime.InteropServices;

[ComImport, Guid("886D8EEB-8CF2-4446-8D02-CDBA1DBDCF99"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface IPropertyStore {
  int GetCount(out uint cProps);
  int GetAt(uint iProp, out PROPERTYKEY pkey);
  int GetValue(ref PROPERTYKEY key, out PROPVARIANT pv);
  int SetValue(ref PROPERTYKEY key, ref PROPVARIANT pv);
  int Commit();
}

[StructLayout(LayoutKind.Sequential)]
struct PROPERTYKEY {
  public Guid fmtid;
  public uint pid;
}

[StructLayout(LayoutKind.Sequential)]
struct PROPVARIANT {
  public ushort vt;
  public ushort wReserved1;
  public ushort wReserved2;
  public ushort wReserved3;
  public IntPtr p;
  public int p2;
}

public class HappyAdhdApp {
  public delegate bool EnumProc(IntPtr hWnd, IntPtr lParam);

  [DllImport("user32.dll")] public static extern bool EnumWindows(EnumProc lpEnumFunc, IntPtr lParam);
  [DllImport("user32.dll")] public static extern int GetWindowText(IntPtr hWnd, StringBuilder lpString, int nMaxCount);
  [DllImport("user32.dll")] public static extern int GetClassName(IntPtr hWnd, StringBuilder lpClassName, int nMaxCount);
  [DllImport("user32.dll")] public static extern bool IsWindowVisible(IntPtr hWnd);
  [DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr hWnd, int nCmdShow);
  [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr hWnd);
  [DllImport("user32.dll")] public static extern bool IsIconic(IntPtr hWnd);
  [DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow();
  [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr hWnd, out uint pid);
  [DllImport("kernel32.dll")] public static extern uint GetCurrentThreadId();
  [DllImport("user32.dll")] public static extern bool AttachThreadInput(uint idAttach, uint idAttachTo, bool fAttach);
  [DllImport("user32.dll")] public static extern bool BringWindowToTop(IntPtr hWnd);
  [DllImport("user32.dll")] public static extern bool SwitchToThisWindow(IntPtr hWnd, bool fAltTab);
  [DllImport("user32.dll")] public static extern void keybd_event(byte bVk, byte bScan, uint dwFlags, UIntPtr dwExtraInfo);
  [DllImport("user32.dll")] public static extern bool SetWindowPos(IntPtr hWnd, IntPtr hWndInsertAfter, int X, int Y, int cx, int cy, uint uFlags);
  [DllImport("user32.dll")] public static extern bool MoveWindow(IntPtr hWnd, int X, int Y, int nWidth, int nHeight, bool bRepaint);
  [DllImport("shell32.dll")] static extern int SHGetPropertyStoreForWindow(IntPtr hwnd, ref Guid iid, out IPropertyStore store);
  [DllImport("shell32.dll", CharSet = CharSet.Unicode)] static extern int SHGetPropertyStoreFromParsingName(string path, IntPtr pbc, int flags, ref Guid iid, out IPropertyStore store);
  [DllImport("ole32.dll")] static extern int PropVariantClear(ref PROPVARIANT pvar);

  static readonly Guid AppModel = new Guid("9F4C2855-9F79-4B39-A8D0-E1D42DE1D5F3");

  public static IntPtr FindByTitle(string needle) {
    IntPtr found = IntPtr.Zero;
    EnumWindows((hWnd, lParam) => {
      if (!IsWindowVisible(hWnd) && !IsIconic(hWnd)) return true;
      var cls = new StringBuilder(256);
      GetClassName(hWnd, cls, cls.Capacity);
      if (!cls.ToString().Equals("Chrome_WidgetWin_1", StringComparison.Ordinal)) return true;
      var sb = new StringBuilder(512);
      GetWindowText(hWnd, sb, sb.Capacity);
      if (sb.ToString().Equals(needle, StringComparison.OrdinalIgnoreCase)) {
        found = hWnd;
        return false;
      }
      return true;
    }, IntPtr.Zero);
    return found;
  }

  public static void Activate(IntPtr hWnd) {
    if (hWnd == IntPtr.Zero) return;
    if (IsIconic(hWnd)) ShowWindow(hWnd, 9);
    else ShowWindow(hWnd, 5);
    uint pid;
    uint targetThread = GetWindowThreadProcessId(hWnd, out pid);
    uint current = GetCurrentThreadId();
    IntPtr foreground = GetForegroundWindow();
    uint foregroundPid;
    uint foregroundThread = GetWindowThreadProcessId(foreground, out foregroundPid);
    AttachThreadInput(current, foregroundThread, true);
    AttachThreadInput(current, targetThread, true);
    keybd_event(0x12, 0, 0, UIntPtr.Zero);
    keybd_event(0x12, 0, 2, UIntPtr.Zero);
    BringWindowToTop(hWnd);
    SwitchToThisWindow(hWnd, true);
    SetWindowPos(hWnd, new IntPtr(-1), 0, 0, 0, 0, 0x0001 | 0x0002 | 0x0040);
    SetWindowPos(hWnd, new IntPtr(-2), 0, 0, 0, 0, 0x0001 | 0x0002 | 0x0040);
    SetForegroundWindow(hWnd);
    AttachThreadInput(current, foregroundThread, false);
    AttachThreadInput(current, targetThread, false);
  }

  static void SetString(IPropertyStore store, uint pid, string value) {
    var key = new PROPERTYKEY { fmtid = AppModel, pid = pid };
    var pv = new PROPVARIANT();
    pv.vt = 31;
    pv.p = Marshal.StringToCoTaskMemUni(value);
    store.SetValue(ref key, ref pv);
    PropVariantClear(ref pv);
  }

  public static void StampWindow(IntPtr hWnd, string appId, string relaunch, string icon, string title) {
    if (hWnd == IntPtr.Zero) return;
    var iid = typeof(IPropertyStore).GUID;
    IPropertyStore store;
    if (SHGetPropertyStoreForWindow(hWnd, ref iid, out store) != 0 || store == null) return;
    SetString(store, 5, appId);
    SetString(store, 2, relaunch);
    SetString(store, 3, icon + ",0");
    SetString(store, 4, title);
    store.Commit();
  }

  public static void StampShortcut(string path, string appId) {
    var iid = typeof(IPropertyStore).GUID;
    IPropertyStore store;
    if (SHGetPropertyStoreFromParsingName(path, IntPtr.Zero, 2, ref iid, out store) != 0 || store == null) return;
    SetString(store, 5, appId);
    store.Commit();
  }
}
"@
}

function Get-AppWindow {
  $byTitle = [HappyAdhdApp]::FindByTitle($windowTitle)
  if ($byTitle -ne [IntPtr]::Zero) {
    return $byTitle
  }
  return [IntPtr]::Zero
}

function Get-FitWindowSize {
  Add-Type -AssemblyName System.Windows.Forms
  $work = [System.Windows.Forms.Screen]::PrimaryScreen.WorkingArea
  $maxX = 0.0
  $maxY = 0.0
  $dataPath = Join-Path $root "data.json"
  if (Test-Path $dataPath) {
    try {
      $payload = Get-Content $dataPath -Raw -Encoding UTF8 | ConvertFrom-Json
      foreach ($item in @($payload.items)) {
        if ($null -ne $item.x) { $maxX = [Math]::Max($maxX, [double]$item.x) }
        if ($null -ne $item.y) { $maxY = [Math]::Max($maxY, [double]$item.y) }
      }
      foreach ($sticker in @($payload.stickers)) {
        if ($null -ne $sticker.x) { $maxX = [Math]::Max($maxX, [double]$sticker.x) }
        if ($null -ne $sticker.y) { $maxY = [Math]::Max($maxY, [double]$sticker.y) }
      }
    } catch {
    }
  }
  $width = [Math]::Max(1175, [int][Math]::Ceiling($maxX + 260))
  $height = [Math]::Max(765, [int][Math]::Ceiling($maxY + 280))
  $width = [Math]::Min([int]($work.Width * 0.90), $width)
  $height = [Math]::Min([int]($work.Height * 0.90), $height)
  $left = $work.Left + [Math]::Max(0, [int](($work.Width - $width) / 2))
  $top = $work.Top + [Math]::Max(0, [int](($work.Height - $height) / 2))
  return @{ Width = $width; Height = $height; Left = $left; Top = $top }
}

function Fit-AppWindow([IntPtr]$handle) {
  if ($handle -eq [IntPtr]::Zero) {
    return
  }
  $size = Get-FitWindowSize
  [void][HappyAdhdApp]::ShowWindow($handle, 9)
  [void][HappyAdhdApp]::MoveWindow($handle, $size.Left, $size.Top, $size.Width, $size.Height, $true)
}

function Show-AppWindow {
  $handle = Get-AppWindow
  if ($handle -eq [IntPtr]::Zero) {
    return $false
  }
  [HappyAdhdApp]::StampWindow($handle, $appId, $relaunch, $iconPath, $windowTitle)
  [HappyAdhdApp]::Activate($handle)
  return $true
}

function Wait-AppWindow {
  foreach ($try in 1..40) {
    if (Show-AppWindow) {
      return $true
    }
    Start-Sleep -Milliseconds 250
  }
  return $false
}

function Get-BrowserPath {
  $candidates = @(
    "${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe",
    "$env:ProgramFiles\Microsoft\Edge\Application\msedge.exe",
    "$env:ProgramFiles\Google\Chrome\Application\chrome.exe",
    "${env:ProgramFiles(x86)}\Google\Chrome\Application\chrome.exe",
    "$env:LOCALAPPDATA\Google\Chrome\Application\chrome.exe"
  )
  foreach ($path in $candidates) {
    if ($path -and (Test-Path $path)) {
      return $path
    }
  }
  return $null
}

function Get-PythonPath {
  $bundled = Join-Path $root "python\python.exe"
  if (Test-Path $bundled) {
    return $bundled
  }
  return "python"
}

function Ensure-Server {
  $listening = Get-NetTCPConnection -LocalPort 8771 -State Listen -ErrorAction SilentlyContinue
  if ($listening) {
    return
  }
  Start-Process -FilePath (Get-PythonPath) -ArgumentList "server.py" -WorkingDirectory $root -WindowStyle Hidden
  foreach ($try in 1..20) {
    Start-Sleep -Milliseconds 250
    try {
      $response = Invoke-WebRequest -Uri $url -UseBasicParsing -TimeoutSec 1
      if ($response.StatusCode -eq 200) {
        return
      }
    } catch {
    }
  }
}

function Update-ShortcutAppId {
  $paths = @(
    (Join-Path ([Environment]::GetFolderPath("Desktop")) "Happy ADHD.lnk"),
    (Join-Path $env:APPDATA "Microsoft\Internet Explorer\Quick Launch\User Pinned\TaskBar\Happy ADHD.lnk")
  )
  foreach ($path in $paths) {
    if (Test-Path $path) {
      [HappyAdhdApp]::StampShortcut($path, $appId)
    }
  }
}

$created = $false
$mutex = New-Object System.Threading.Mutex($true, "Local\HappyADHD.Launch", [ref]$created)
if (-not $created) {
  [void]$mutex.WaitOne(15000)
  try {
    if (-not (Wait-AppWindow)) {
      Ensure-Server
    }
  } finally {
    $mutex.ReleaseMutex() | Out-Null
  }
  return
}

try {
  Update-ShortcutAppId
  if (Show-AppWindow) {
    return
  }

  Ensure-Server

  $browser = Get-BrowserPath
  if (-not $browser) {
    Start-Process $url
    return
  }

  New-Item -ItemType Directory -Path $profileDir -Force | Out-Null
  $size = Get-FitWindowSize
  Start-Process -FilePath $browser -ArgumentList @(
    "--app=$url",
    "--user-data-dir=$profileDir",
    "--no-first-run",
    "--no-default-browser-check",
    "--disable-sync",
    "--disable-translate",
    "--disable-features=Translate",
    "--lang=ru",
    "--window-position=$($size.Left),$($size.Top)",
    "--window-size=$($size.Width),$($size.Height)"
  )
  if (Wait-AppWindow) {
    Fit-AppWindow (Get-AppWindow)
  }
} finally {
  $mutex.ReleaseMutex() | Out-Null
}
