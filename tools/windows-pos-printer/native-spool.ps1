$ErrorActionPreference='Stop'
[Console]::OutputEncoding=[System.Text.Encoding]::UTF8
[Console]::InputEncoding=[System.Text.Encoding]::UTF8
Add-Type -TypeDefinition @'
using System;
using System.Runtime.InteropServices;
public class MyeonggaSpool {
 [StructLayout(LayoutKind.Sequential,CharSet=CharSet.Unicode)] public class DocInfo {
  [MarshalAs(UnmanagedType.LPWStr)] public string Name="Myeongga text label";
  [MarshalAs(UnmanagedType.LPWStr)] public string Output=null;
  [MarshalAs(UnmanagedType.LPWStr)] public string Type="RAW";
 }
 public class Result { public bool ok; public string stage; public int win32Code; public uint jobId; public string outcome; public uint queueFlags; public int queueCheckCode; }
 [DllImport("winspool.drv",EntryPoint="OpenPrinterW",SetLastError=true,CharSet=CharSet.Unicode)] static extern bool OpenPrinter(string name,out IntPtr handle,IntPtr defaults);
 [DllImport("winspool.drv",SetLastError=true)] static extern bool ClosePrinter(IntPtr handle);
 [DllImport("winspool.drv",EntryPoint="StartDocPrinterW",SetLastError=true,CharSet=CharSet.Unicode)] static extern uint StartDocPrinter(IntPtr handle,int level,[In] DocInfo info);
 [DllImport("winspool.drv",SetLastError=true)] static extern bool StartPagePrinter(IntPtr handle);
 [DllImport("winspool.drv",SetLastError=true)] static extern bool WritePrinter(IntPtr handle,IntPtr data,int count,out int written);
 [DllImport("winspool.drv",SetLastError=true)] static extern bool EndPagePrinter(IntPtr handle);
 [DllImport("winspool.drv",SetLastError=true)] static extern bool EndDocPrinter(IntPtr handle);
 [StructLayout(LayoutKind.Sequential)] class JobHeader { public uint Id; public IntPtr Printer,Machine,User,Document,Datatype,StatusText; public uint Status; }
 [DllImport("winspool.drv",EntryPoint="GetJobW",SetLastError=true,CharSet=CharSet.Unicode)] static extern bool GetJob(IntPtr handle,uint jobId,uint level,IntPtr data,uint size,out uint needed);
 public static Result Inspect(string name,uint id) {
  var r=new Result {ok=false,jobId=id,stage="GetJob",outcome="submitted"};IntPtr h=IntPtr.Zero,buffer=IntPtr.Zero;
  if(!OpenPrinter(name,out h,IntPtr.Zero)){r.queueCheckCode=Marshal.GetLastWin32Error();return r;}
  try {uint needed;GetJob(h,id,1,IntPtr.Zero,0,out needed);if(needed==0||needed>1048576){r.queueCheckCode=Marshal.GetLastWin32Error();return r;}
   buffer=Marshal.AllocHGlobal((int)needed);if(!GetJob(h,id,1,buffer,needed,out needed)){r.queueCheckCode=Marshal.GetLastWin32Error();return r;}
   var job=(JobHeader)Marshal.PtrToStructure(buffer,typeof(JobHeader));r.queueFlags=job.Status;r.ok=true;return r;
  }finally{if(buffer!=IntPtr.Zero)Marshal.FreeHGlobal(buffer);ClosePrinter(h);}
 }
 public static Result Submit(string name,byte[] bytes,bool probe) {
  var r=new Result {ok=false,stage="OpenPrinter",outcome="failed"};IntPtr h=IntPtr.Zero;IntPtr memory=IntPtr.Zero;bool started=false,page=false;
  if(!OpenPrinter(name,out h,IntPtr.Zero)){r.win32Code=Marshal.GetLastWin32Error();return r;}
  try {
   if(probe){r.ok=true;r.stage="ready";return r;}
   r.stage="StartDocPrinter";r.jobId=StartDocPrinter(h,1,new DocInfo());
   if(r.jobId==0){r.win32Code=Marshal.GetLastWin32Error();return r;}started=true;r.outcome="unknown";
   r.stage="StartPagePrinter";if(!StartPagePrinter(h)){r.win32Code=Marshal.GetLastWin32Error();return r;}page=true;
   memory=Marshal.AllocHGlobal(bytes.Length);Marshal.Copy(bytes,0,memory,bytes.Length);int offset=0;
   r.stage="WritePrinter";while(offset<bytes.Length){int wrote;if(!WritePrinter(h,IntPtr.Add(memory,offset),bytes.Length-offset,out wrote)){r.win32Code=Marshal.GetLastWin32Error();return r;}if(wrote<=0){r.win32Code=29;return r;}offset+=wrote;}
   r.stage="EndPagePrinter";if(!EndPagePrinter(h)){r.win32Code=Marshal.GetLastWin32Error();return r;}page=false;
   r.stage="EndDocPrinter";if(!EndDocPrinter(h)){r.win32Code=Marshal.GetLastWin32Error();return r;}started=false;
   r.ok=true;r.stage="submitted";r.outcome="submitted";return r;
  } finally {
   if(memory!=IntPtr.Zero)Marshal.FreeHGlobal(memory);
   // Never cancel, purge, replace a driver, change a port or touch another job.
   if(page)EndPagePrinter(h);if(started)EndDocPrinter(h);ClosePrinter(h);
  }
 }
}
'@
try {
 $request=[Console]::In.ReadToEnd() | ConvertFrom-Json
 if($request.action -eq 'probe'){$result=[MyeonggaSpool]::Submit([string]$request.printer,[byte[]]@(),$true)}
 elseif($request.action -eq 'print'){$bytes=[Convert]::FromBase64String([string]$request.data);$result=[MyeonggaSpool]::Submit([string]$request.printer,$bytes,$false)}
 elseif($request.action -eq 'job'){$result=[MyeonggaSpool]::Inspect([string]$request.printer,[uint32]$request.jobId)}
 else {throw 'invalid_action'}
 $result | ConvertTo-Json -Compress
} catch { @{ok=$false;stage='native';win32Code=0;jobId=0;outcome='unknown'} | ConvertTo-Json -Compress }
