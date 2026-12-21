export interface GpuSystemSpecCatalogItem {
  id: string;
  number: number; // B: 번호
  lineup: 'NVIDIA DGX' | 'OEM HGX'; // C: 구분
  generation: string; // D: 세대
  specification: string; // E: 주요 사양
  systemUnit: string; // F: 시스템 단위
  gpuConfigUnit: string; // G: GPU 개수와 구성 단위
  vramSpec: string; // H: GPU 당 VRAM/총 VRAM
  hbmBandwidth: string; // I: HBM Bandwidth (GPU 당)
  gpuInterconnect: string; // J: GPU 간 연결 방식
  nvlinkScaleUp: string; // K: NVLink (Scale-up)
  cpuCount: string; // L: CPU 개수
  systemRam: string; // M: 시스템 RAM
  storageArchitecture: string; // N: 스토리지 구조
  externalNetwork: string; // O: 외부 NW (Scale-out)
  clusterNetwork: string; // P: 클러스터 Network
  gpuTdp: string; // Q: GPU TDP
  cpuTdp: string; // R: CPU TDP
  systemTdp: string; // S: 시스템 TDP
  itPowerKw: string; // T: 시스템/랙 IT 전력
  coolingType: 'Air Cooling' | 'Direct Liquid Cooling'; // U: 권장 냉각 방식
  // V~AB: Upload / Cost reference attributes
  systemPriceUsd: string; // V: GPU System 구매가
  storageRequirements: {
    poc: string; // W: 최소형 PoC/추론중심 스토리지 필요량
    standard: string; // Y: 표준형 스토리지 필요량
    large: string; // AA: 대규모 학습형 스토리지 필요량
  };
  storagePricesUsd: {
    poc: string; // X: 최소형 스토리지 구매가
    standard: string; // Z: 표준형 스토리지 구매가
    large: string; // AB: 대규모 스토리지 구매가
  };
}

export const GPU_SYSTEM_CATALOG: GpuSystemSpecCatalogItem[] = [
  {
    id: '1_NVIDIA DGX H100',
    number: 1,
    lineup: 'NVIDIA DGX',
    generation: 'H100',
    specification: 'Hopper; 8x H100 SXM5 80GB; 4x NVSwitch',
    systemUnit: '1 Server',
    gpuConfigUnit: '8 GPU / 1 server',
    vramSpec: '80GB x8 = 640GB HBM3',
    hbmBandwidth: '3.35TB/s',
    gpuInterconnect: '4th Gen NVLink + 4x NVSwitch',
    nvlinkScaleUp: '900GB/s per GPU; 3.6TB/s aggregate',
    cpuCount: '2',
    systemRam: '2TB DDR5 RAM',
    storageArchitecture: '2x 1.92TB NVMe RAID1 (OS); 8x 3.84TB NVMe data',
    externalNetwork: '4x OSFP(8x ConnectX-7 400Gb/s + 2x BF3 DPU)',
    clusterNetwork: 'Quantum-2 InfiniBand / Spectrum Ethernet',
    gpuTdp: '700W x8',
    cpuTdp: '350W x2',
    systemTdp: '10.2 kW',
    itPowerKw: '10.2 kW',
    coolingType: 'Air Cooling',
    systemPriceUsd: '400,000 USD',
    storageRequirements: {
      poc: '공유 성능형 2 TiB; 오브젝트/백업 10 TiB; 읽기 목표 2–4 GB/s',
      standard: '공유 성능형 10 TiB; 오브젝트/백업 40 TiB; 읽기 목표 8–16 GB/s',
      large: '공유 성능형 30 TiB; 오브젝트/백업 100 TiB; 읽기 목표 30–40 GB/s',
    },
    storagePricesUsd: {
      poc: '16,000 USD',
      standard: '50,000 USD',
      large: '140,000 USD',
    },
  },
  {
    id: '2_NVIDIA DGX H200',
    number: 2,
    lineup: 'NVIDIA DGX',
    generation: 'H200',
    specification: 'Hopper; 8x H200 SXM5 141GB; 4x NVSwitch',
    systemUnit: '1 Server',
    gpuConfigUnit: '8 GPU / 1 server',
    vramSpec: '141GB x8 = 1,128GB HBM3e',
    hbmBandwidth: '4.8TB/s',
    gpuInterconnect: '4th Gen NVLink + 4x NVSwitch',
    nvlinkScaleUp: '900GB/s per GPU; 3.7TB/s aggregate',
    cpuCount: '2',
    systemRam: '2TB DDR5 RAM',
    storageArchitecture: '2x 1.92TB NVMe RAID1 (OS); 8x 3.84TB NVMe data',
    externalNetwork: '4x OSFP(8x ConnectX-7 400Gb/s + 2x BF3 DPU)',
    clusterNetwork: 'Quantum-2 InfiniBand / Spectrum Ethernet',
    gpuTdp: '700W x8',
    cpuTdp: '350W x2',
    systemTdp: '10.2 kW',
    itPowerKw: '10.2 kW',
    coolingType: 'Air Cooling',
    systemPriceUsd: '500,000 USD',
    storageRequirements: {
      poc: '공유 성능형 2 TiB; 오브젝트/백업 10 TiB; 읽기 목표 2–4 GB/s',
      standard: '공유 성능형 10 TiB; 오브젝트/백업 40 TiB; 읽기 목표 8–16 GB/s',
      large: '공유 성능형 30 TiB; 오브젝트/백업 100 TiB; 읽기 목표 30–40 GB/s',
    },
    storagePricesUsd: {
      poc: '16,000 USD',
      standard: '50,000 USD',
      large: '140,000 USD',
    },
  },
  {
    id: '3_NVIDIA DGX GB200',
    number: 3,
    lineup: 'NVIDIA DGX',
    generation: 'GB200',
    specification: 'Grace Blackwell compute tray; 2x GB200 Superchip',
    systemUnit: '1 Server',
    gpuConfigUnit: '4 GPU + 2 Grace CPU / compute tray',
    vramSpec: '186GB x4 = 744GB HBM3e',
    hbmBandwidth: '8.0TB/s',
    gpuInterconnect: '5th Gen NVLink + NVLink Switch',
    nvlinkScaleUp: '1.8TB/s per GPU',
    cpuCount: '2',
    systemRam: '72 Arm cores; 960GB LPDDR5X per CPU; 1.92TB total',
    storageArchitecture: '1x 1.92TB M.2 NVMe (OS); 4x 3.84TB E1.S NVMe SW RAID0 data',
    externalNetwork: '4x ConnectX-7 400Gb/s class + 2x BlueField-3 400Gb/s DPU',
    clusterNetwork: 'Quantum-2 InfiniBand / Spectrum-X Ethernet',
    gpuTdp: '1,200W x4',
    cpuTdp: '300W x2',
    systemTdp: '약 6.7 kW / 4-GPU compute tray',
    itPowerKw: '6.7 kW',
    coolingType: 'Direct Liquid Cooling',
    systemPriceUsd: '200,000 USD',
    storageRequirements: {
      poc: '공유 성능형 1 TiB; 오브젝트/백업 5 TiB; 읽기 목표 1–2 GB/s',
      standard: '공유 성능형 5 TiB; 오브젝트/백업 20 TiB; 읽기 목표 4–8 GB/s',
      large: '공유 성능형 15 TiB; 오브젝트/백업 50 TiB; 읽기 목표 15–20 GB/s',
    },
    storagePricesUsd: {
      poc: '14,000 USD',
      standard: '39,000 USD',
      large: '110,000 USD',
    },
  },
  {
    id: '4_NVIDIA DGX GB300',
    number: 4,
    lineup: 'NVIDIA DGX',
    generation: 'GB300',
    specification: 'Grace Blackwell Ultra compute tray; GB300 generation',
    systemUnit: '1 Server',
    gpuConfigUnit: '4 GPU + 2 Grace CPU / compute tray',
    vramSpec: '288GB x4 = 1,152GB HBM3e',
    hbmBandwidth: '8.0TB/s',
    gpuInterconnect: '5th Gen NVLink + NVLink Switch',
    nvlinkScaleUp: '1.8TB/s per GPU',
    cpuCount: '2',
    systemRam: '72 Arm cores; 960GB LPDDR5X per CPU; 1.92TB total',
    storageArchitecture: '1x 1.92TB M.2 NVMe (OS); 4x 3.84TB E1.S NVMe SW RAID0 data',
    externalNetwork: '4x ConnectX-8 800Gb/s class + 1–2x BlueField-3 400Gb/s DPU',
    clusterNetwork: 'Quantum-X800 InfiniBand / Spectrum-X Ethernet',
    gpuTdp: '1,400W x4',
    cpuTdp: '300W x2',
    systemTdp: '약 7.5 kW / 4-GPU compute tray',
    itPowerKw: '7.5 kW',
    coolingType: 'Direct Liquid Cooling',
    systemPriceUsd: '280,000 USD',
    storageRequirements: {
      poc: '공유 성능형 1 TiB; 오브젝트/백업 5 TiB; 읽기 목표 1–2 GB/s',
      standard: '공유 성능형 5 TiB; 오브젝트/백업 20 TiB; 읽기 목표 4–8 GB/s',
      large: '공유 성능형 15 TiB; 오브젝트/백업 50 TiB; 읽기 목표 15–20 GB/s',
    },
    storagePricesUsd: {
      poc: '14,000 USD',
      standard: '39,000 USD',
      large: '110,000 USD',
    },
  },
  {
    id: '5_NVIDIA DGX GB200 NVL72',
    number: 5,
    lineup: 'NVIDIA DGX',
    generation: 'GB200 NVL72',
    specification: '72 Blackwell GPU + 36 Grace CPU; 18 compute trays + 9 NVLink switch trays',
    systemUnit: '1 Rack',
    gpuConfigUnit: '72 GPU / 1 rack',
    vramSpec: '186GB x72 = 13.4TB HBM3e',
    hbmBandwidth: '8.0TB/s',
    gpuInterconnect: '5th Gen NVLink + NVLink Switch',
    nvlinkScaleUp: '1.8TB/s per GPU',
    cpuCount: '36',
    systemRam: '2,592 Arm cores; 17TB LPDDR5X system memory',
    storageArchitecture: '18x 1.92TB M.2 NVMe (OS); 72x 3.84TB E1.S NVMe SW RAID0 data',
    externalNetwork: '72x ConnectX-7 400Gb/s class + 36x BlueField-3 400Gb/s DPU',
    clusterNetwork: 'Quantum-2 InfiniBand / Spectrum-X Ethernet',
    gpuTdp: '1,200W x72',
    cpuTdp: '300W x36',
    systemTdp: '약 120 kW / rack',
    itPowerKw: '135.0 kW',
    coolingType: 'Direct Liquid Cooling',
    systemPriceUsd: '3,200,000 USD',
    storageRequirements: {
      poc: '공유 성능형 18 TiB; 오브젝트/백업 90 TiB; 읽기 목표 18–36 GB/s',
      standard: '공유 성능형 90 TiB; 오브젝트/백업 360 TiB; 읽기 목표 72–144 GB/s',
      large: '공유 성능형 270 TiB; 오브젝트/백업 900 TiB; 읽기 목표 270–360 GB/s',
    },
    storagePricesUsd: {
      poc: '175,000 USD',
      standard: '475,000 USD',
      large: '1,300,000 USD',
    },
  },
  {
    id: '6_NVIDIA DGX GB300 NVL72',
    number: 6,
    lineup: 'NVIDIA DGX',
    generation: 'GB300 NVL72',
    specification: '72 Blackwell Ultra GPU + 36 Grace CPU; 18 compute trays + 9 NVLink switch trays',
    systemUnit: '1 Rack',
    gpuConfigUnit: '72 GPU / 1 rack',
    vramSpec: '288GB x72 = 20.7TB HBM3e',
    hbmBandwidth: '8.0TB/s',
    gpuInterconnect: '5th Gen NVLink + NVLink Switch',
    nvlinkScaleUp: '1.8TB/s per GPU',
    cpuCount: '36',
    systemRam: '2,592 Arm cores; 17TB LPDDR5X system memory',
    storageArchitecture: '18x 1.92TB M.2 NVMe (OS); 72x 3.84TB E1.S NVMe SW RAID0 data',
    externalNetwork: '72x ConnectX-8 800Gb/s class + 18–36x BlueField-3 400Gb/s DPU',
    clusterNetwork: 'Quantum-X800 InfiniBand / Spectrum-X Ethernet',
    gpuTdp: '1,400W x72',
    cpuTdp: '300W x36',
    systemTdp: '약 135 kW / rack',
    itPowerKw: '142.0 kW',
    coolingType: 'Direct Liquid Cooling',
    systemPriceUsd: '4,400,000 USD',
    storageRequirements: {
      poc: '공유 성능형 18 TiB; 오브젝트/백업 90 TiB; 읽기 목표 18–36 GB/s',
      standard: '공유 성능형 90 TiB; 오브젝트/백업 360 TiB; 읽기 목표 72–144 GB/s',
      large: '공유 성능형 270 TiB; 오브젝트/백업 900 TiB; 읽기 목표 270–360 GB/s',
    },
    storagePricesUsd: {
      poc: '175,000 USD',
      standard: '475,000 USD',
      large: '1,300,000 USD',
    },
  },
  {
    id: '7_OEM HGX H100',
    number: 7,
    lineup: 'OEM HGX',
    generation: 'H100',
    specification: 'Representative OEMs: Dell PowerEdge XE9680 (6U) / Supermicro SYS-821GE-TNHR (8U); 8x H100 SXM5 + NVSwitch',
    systemUnit: '1 Server',
    gpuConfigUnit: '8 GPU / Dell 6U or Supermicro 8U server',
    vramSpec: '80GB x8 = 640GB HBM3',
    hbmBandwidth: '3.35TB/s',
    gpuInterconnect: '4th Gen NVLink + 4x NVSwitch',
    nvlinkScaleUp: '900GB/s per GPU; 3.7TB/s aggregate',
    cpuCount: '2',
    systemRam: 'Dell: dual Intel Xeon, up to 8TB DDR5; Supermicro: dual Xeon, 32 DIMM slots, up to 8TB',
    storageArchitecture: 'Dell: 8x 2.5in NVMe or 16x E3.S; Supermicro: up to 19x 2.5in hot-swap drives',
    externalNetwork: 'Dell / Supermicro: 8x 400Gb/s ConnectX-7 class NICs available; GPUDirect RDMA',
    clusterNetwork: 'Quantum-2 InfiniBand or 400GbE Ethernet',
    gpuTdp: '700W x8',
    cpuTdp: '350W x2',
    systemTdp: '약 7–10.2 kW / server',
    itPowerKw: '10.2 kW',
    coolingType: 'Air Cooling',
    systemPriceUsd: '312,500 USD',
    storageRequirements: {
      poc: '공유 성능형 2 TiB; 오브젝트/백업 10 TiB; 읽기 목표 2–4 GB/s',
      standard: '공유 성능형 10 TiB; 오브젝트/백업 40 TiB; 읽기 목표 8–16 GB/s',
      large: '공유 성능형 30 TiB; 오브젝트/백업 100 TiB; 읽기 목표 30–40 GB/s',
    },
    storagePricesUsd: {
      poc: '16,000 USD',
      standard: '50,000 USD',
      large: '140,000 USD',
    },
  },
  {
    id: '8_OEM HGX H200',
    number: 8,
    lineup: 'OEM HGX',
    generation: 'H200',
    specification: 'Representative OEMs: Dell PowerEdge XE9680 (6U) / Supermicro SYS-821GE-TNHR (8U); 8x H200 SXM5 + NVSwitch',
    systemUnit: '1 Server',
    gpuConfigUnit: '8 GPU / Dell 6U or Supermicro 8U server',
    vramSpec: '141GB x8 = 1,128GB HBM3e',
    hbmBandwidth: '4.8TB/s',
    gpuInterconnect: '4th Gen NVLink + 4x NVSwitch',
    nvlinkScaleUp: '900GB/s per GPU; 3.7TB/s aggregate',
    cpuCount: '2',
    systemRam: 'Dell: dual Intel Xeon, up to 8TB DDR5; Supermicro: dual Xeon, 32 DIMM slots, up to 8TB',
    storageArchitecture: 'Dell: 8x 2.5in NVMe or 16x E3.S; Supermicro: up to 19x 2.5in hot-swap drives',
    externalNetwork: 'Dell / Supermicro: 8x 400Gb/s ConnectX-7 class NICs available; GPUDirect RDMA',
    clusterNetwork: 'Quantum-2 InfiniBand or 400GbE Ethernet',
    gpuTdp: '700W x8',
    cpuTdp: '350W x2',
    systemTdp: '약 7–10.2 kW / server',
    itPowerKw: '10.2 kW',
    coolingType: 'Air Cooling',
    systemPriceUsd: '461,500 USD',
    storageRequirements: {
      poc: '공유 성능형 2 TiB; 오브젝트/백업 10 TiB; 읽기 목표 2–4 GB/s',
      standard: '공유 성능형 10 TiB; 오브젝트/백업 40 TiB; 읽기 목표 8–16 GB/s',
      large: '공유 성능형 30 TiB; 오브젝트/백업 100 TiB; 읽기 목표 30–40 GB/s',
    },
    storagePricesUsd: {
      poc: '16,000 USD',
      standard: '50,000 USD',
      large: '140,000 USD',
    },
  },
  {
    id: '9_OEM HGX GB200',
    number: 9,
    lineup: 'OEM HGX',
    generation: 'GB200',
    specification: 'Representative OEM: Dell XE8712 / Supermicro ARS-121GL-NB2B-LCC; 1U liquid-cooled GB200 NVL4 node',
    systemUnit: '1 Server',
    gpuConfigUnit: '4 GPU + 2 Grace CPU / 1U liquid-cooled node',
    vramSpec: '186GB x4 = 744GB HBM3e',
    hbmBandwidth: '8.0TB/s',
    gpuInterconnect: '5th Gen NVLink + NVLink Switch',
    nvlinkScaleUp: '1.8TB/s per GPU',
    cpuCount: '2',
    systemRam: '72 Arm cores; 1.92TB LPDDR5X total',
    storageArchitecture: '1x 1.92TB M.2 NVMe (OS); up to 8x E1.S PCIe Gen5 NVMe data',
    externalNetwork: '4x ConnectX-7 400Gb/s + up to 2x BlueField-3 DPU',
    clusterNetwork: 'Quantum-2 InfiniBand / Spectrum-X Ethernet',
    gpuTdp: '1,200W x4',
    cpuTdp: '300W x2',
    systemTdp: '약 6.7 kW / 4-GPU compute tray',
    itPowerKw: '6.7 kW',
    coolingType: 'Direct Liquid Cooling',
    systemPriceUsd: '177,500 USD',
    storageRequirements: {
      poc: '공유 성능형 1 TiB; 오브젝트/백업 5 TiB; 읽기 목표 1–2 GB/s',
      standard: '공유 성능형 5 TiB; 오브젝트/백업 20 TiB; 읽기 목표 4–8 GB/s',
      large: '공유 성능형 15 TiB; 오브젝트/백업 50 TiB; 읽기 목표 15–20 GB/s',
    },
    storagePricesUsd: {
      poc: '14,000 USD',
      standard: '39,000 USD',
      large: '110,000 USD',
    },
  },
  {
    id: '10_OEM HGX GB300',
    number: 10,
    lineup: 'OEM HGX',
    generation: 'GB300',
    specification: 'Representative OEM: Dell XE9712 / Supermicro GB300 rack solution; 4-GPU tray is liquid-cooled rack building block',
    systemUnit: '1 Server',
    gpuConfigUnit: '4 GPU + 2 Grace CPU / liquid-cooled compute tray',
    vramSpec: '288GB x4 = 1,152GB HBM3e',
    hbmBandwidth: '8.0TB/s',
    gpuInterconnect: '6th Gen NVLink + NVLink Switch',
    nvlinkScaleUp: '1.8TB/s per GPU',
    cpuCount: '2',
    systemRam: '72 Arm cores; 1.92TB LPDDR5X total',
    storageArchitecture: '1x 1.92TB M.2 NVMe (OS); 4x–8x E1.S NVMe data + rack-scale NVMe-oF / parallel FS',
    externalNetwork: 'ConnectX-8 up to 800Gb/s',
    clusterNetwork: 'Quantum-X800 InfiniBand / Spectrum-X Ethernet',
    gpuTdp: '1,400W x4',
    cpuTdp: '300W x2',
    systemTdp: '약 7.5 kW / 4-GPU compute tray',
    itPowerKw: '7.5 kW',
    coolingType: 'Direct Liquid Cooling',
    systemPriceUsd: '245,000 USD',
    storageRequirements: {
      poc: '공유 성능형 1 TiB; 오브젝트/백업 5 TiB; 읽기 목표 1–2 GB/s',
      standard: '공유 성능형 5 TiB; 오브젝트/백업 20 TiB; 읽기 목표 4–8 GB/s',
      large: '공유 성능형 15 TiB; 오브젝트/백업 50 TiB; 읽기 목표 15–20 GB/s',
    },
    storagePricesUsd: {
      poc: '14,000 USD',
      standard: '39,000 USD',
      large: '110,000 USD',
    },
  },
  {
    id: '11_OEM HGX GB200 NVL72',
    number: 11,
    lineup: 'OEM HGX',
    generation: 'GB200 NVL72',
    specification: 'Representative OEM racks: Dell IR7000 + XE9712 / Supermicro SRS-GB200-NVL72',
    systemUnit: '1 Rack',
    gpuConfigUnit: '72 GPU / 1 rack',
    vramSpec: '186GB x72 = 13.4TB HBM3e',
    hbmBandwidth: '8.0TB/s',
    gpuInterconnect: '5th Gen NVLink + NVLink Switch',
    nvlinkScaleUp: '1.8TB/s per GPU',
    cpuCount: '36',
    systemRam: '2,592 Arm cores; 17TB LPDDR5X',
    storageArchitecture: '18x 1.92TB M.2 NVMe (OS); up to 8x E1.S Gen5 per tray + external parallel FS / NVMe-oF',
    externalNetwork: '4x ConnectX-7 400Gb/s per compute tray',
    clusterNetwork: 'Quantum-2 InfiniBand / Spectrum-X Ethernet',
    gpuTdp: '1,200W x72',
    cpuTdp: '300W x36',
    systemTdp: '약 120 kW / rack',
    itPowerKw: '135.0 kW',
    coolingType: 'Direct Liquid Cooling',
    systemPriceUsd: '3,200,000 USD',
    storageRequirements: {
      poc: '공유 성능형 18 TiB; 오브젝트/백업 90 TiB; 읽기 목표 18–36 GB/s',
      standard: '공유 성능형 90 TiB; 오브젝트/백업 360 TiB; 읽기 목표 72–144 GB/s',
      large: '공유 성능형 270 TiB; 오브젝트/백업 900 TiB; 읽기 목표 270–360 GB/s',
    },
    storagePricesUsd: {
      poc: '175,000 USD',
      standard: '475,000 USD',
      large: '1,300,000 USD',
    },
  },
  {
    id: '12_OEM HGX GB300 NVL72',
    number: 12,
    lineup: 'OEM HGX',
    generation: 'GB300 NVL72',
    specification: 'Representative OEM racks: Dell IRSS + XE9712 / Supermicro SRS-GB300-NVL72',
    systemUnit: '1 Rack',
    gpuConfigUnit: '72 GPU / 1 rack',
    vramSpec: '288GB x72 = 20.7TB HBM3e',
    hbmBandwidth: '8.0TB/s',
    gpuInterconnect: '5th Gen NVLink + NVLink Switch',
    nvlinkScaleUp: '1.8TB/s per GPU',
    cpuCount: '36',
    systemRam: '2,592 Arm cores; 17TB LPDDR5X',
    storageArchitecture: '18x 1.92TB M.2 NVMe (OS); 4x–8x E1.S NVMe per tray + external parallel FS / NVMe-oF',
    externalNetwork: 'ConnectX-8 up to 800Gb/s',
    clusterNetwork: 'Quantum-X800 InfiniBand / Spectrum-X Ethernet',
    gpuTdp: '1,400W x72',
    cpuTdp: '300W x36',
    systemTdp: '약 135 kW / rack',
    itPowerKw: '142.0 kW',
    coolingType: 'Direct Liquid Cooling',
    systemPriceUsd: '4,400,000 USD',
    storageRequirements: {
      poc: '공유 성능형 18 TiB; 오브젝트/백업 90 TiB; 읽기 목표 18–36 GB/s',
      standard: '공유 성능형 90 TiB; 오브젝트/백업 360 TiB; 읽기 목표 72–144 GB/s',
      large: '공유 성능형 270 TiB; 오브젝트/백업 900 TiB; 읽기 목표 270–360 GB/s',
    },
    storagePricesUsd: {
      poc: '175,000 USD',
      standard: '475,000 USD',
      large: '1,300,000 USD',
    },
  },
];

export const GPU_SYSTEM_CATALOG_BY_ID: Record<string, GpuSystemSpecCatalogItem> =
  Object.fromEntries(GPU_SYSTEM_CATALOG.map((item) => [item.id, item]));

export type StorageTierKey = 'poc' | 'standard' | 'large';

export const STORAGE_CAPACITY_OPTIONS = [
  '최소형 PoC/추론중심 스토리지 필요량',
  '표준형 권장 스토리지 필요량',
  '대규모 학습형 스토리지 필요량',
] as const;

export const STORAGE_TIER_KEY_MAP: Record<string, StorageTierKey> = {
  '최소형 PoC/추론중심 스토리지 필요량': 'poc',
  '표준형 권장 스토리지 필요량': 'standard',
  '대규모 학습형 스토리지 필요량': 'large',
};

export function resolveStoragePerGpuRequirement(
  gpuSystemType: string,
  storageCapacity: string
): string {
  const tierKey = STORAGE_TIER_KEY_MAP[storageCapacity];
  const item = GPU_SYSTEM_CATALOG_BY_ID[gpuSystemType];
  if (!tierKey || !item) return '';
  return item.storageRequirements[tierKey];
}
