# Read the temperature reported by each graphics driver. Native Windows
# structures are defined in d3dkmthk.h. No privileged access or vendor SDK.
param([switch]$Watch)
$ErrorActionPreference = 'Stop'
Add-Type -TypeDefinition @'
using System;
using System.Collections.Generic;
using System.Runtime.InteropServices;
public static class AtelierThermal {
    [StructLayout(LayoutKind.Sequential)]
    struct Adapter { public UInt32 Handle, LuidLow, LuidHigh, Sources, Flags; }
    [StructLayout(LayoutKind.Sequential)]
    struct Adapters {
        public UInt32 Count;
        [MarshalAs(UnmanagedType.ByValArray,SizeConst=16)] public Adapter[] Items;
    }
    [StructLayout(LayoutKind.Sequential)]
    struct Query { public UInt32 Handle, Type; public IntPtr Data; public UInt32 Size; }
    [StructLayout(LayoutKind.Sequential)]
    struct Stats {
        public UInt32 Index;
        public UInt64 Clock, MaxClock, BoostClock, Bandwidth, BusBandwidth;
        public UInt32 Fan, Power, DeciC;
        public Byte Override;
    }
    [DllImport("gdi32.dll")] static extern int D3DKMTEnumAdapters(ref Adapters list);
    [DllImport("gdi32.dll")] static extern int D3DKMTQueryAdapterInfo(ref Query query);
    [DllImport("gdi32.dll")] static extern int D3DKMTCloseAdapter(ref UInt32 h);
    public static int[] Sample() {
        var readings=new List<int>();
        var list=new Adapters { Count=16, Items=new Adapter[16] };
        if(D3DKMTEnumAdapters(ref list)!=0)return readings.ToArray();
        int size=Marshal.SizeOf(typeof(Stats));
        IntPtr data=Marshal.AllocHGlobal(size);
        try {
            for(int i=0;i<Math.Min(16,list.Count);i++){
                Marshal.StructureToPtr(new Stats(),data,false);
                var q=new Query{Handle=list.Items[i].Handle,Type=62,Data=data,Size=(uint)size};
                if(D3DKMTQueryAdapterInfo(ref q)!=0)continue;
                var perf=(Stats)Marshal.PtrToStructure(data,typeof(Stats));
                if(perf.DeciC>0 && perf.DeciC<1500)readings.Add((int)perf.DeciC);
            }
        } finally {
            Marshal.FreeHGlobal(data);
            for(int i=0;i<Math.Min(16,list.Count);i++)D3DKMTCloseAdapter(ref list.Items[i].Handle);
        }
        return readings.ToArray();
    }
}
'@
do {
    $values = [AtelierThermal]::Sample()
    [Console]::WriteLine('[' + ($values -join ',') + ']')
    if ($Watch) { Start-Sleep -Milliseconds 2000 }
} while ($Watch)
