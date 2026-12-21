export interface GpuSystemEasyDescription {
  specification: string;
  systemUnit: string;
  gpuConfigUnit: string;
  vramSpec: string;
  cpuCount: string;
  systemRam: string;
  gpuInterconnect: string;
  hbmBandwidth: string;
  nvlinkScaleUp: string;
  externalNetwork: string;
  clusterNetwork: string;
  storageArchitecture: string;
  gpuTdp: string;
  cpuTdp: string;
  itPowerKw: string;
  systemTdp: string;
  coolingType: string;
}

export const GPU_SYSTEM_EASY_DESCRIPTIONS: Record<
  string,
  GpuSystemEasyDescription
> = {
  '1_NVIDIA DGX H100': {
    specification: 'Hopper 세대 H100 GPU 8개 + NVSwitch 4개 일체형 AI 서버',
    systemUnit: '독립 서버 1대 단위',
    gpuConfigUnit: '서버 1대에 GPU 8개 장착',
    vramSpec: 'GPU 1개당 80GB, 8개 합산 총 640GB HBM3 메모리',
    cpuCount: '서버 1대에 CPU 2개 장착',
    systemRam: 'CPU 작업용 시스템 메모리 총 2TB DDR5',
    gpuInterconnect: '4세대 NVLink와 스위치 4개로 GPU끼리 고속 연결',
    hbmBandwidth: 'GPU 1개가 메모리와 초당 3.35TB 속도로 데이터 전송',
    nvlinkScaleUp: 'GPU 1개당 초당 900GB, 서버 전체 합산 초당 3.6TB 전송 속도',
    externalNetwork:
      '400Gb급 고속 네트워크 포트 8개 + 데이터 처리 장치(DPU) 2개로 외부 연결',
    clusterNetwork: 'InfiniBand 또는 Spectrum 이더넷 고속 통신망 선택',
    storageArchitecture:
      '운영체제용 1.92TB SSD 2개(이중화 백업) + 데이터용 3.84TB SSD 8개',
    gpuTdp: 'GPU 1개당 700W, 8개 합산 5.6kW',
    cpuTdp: 'CPU 1개당 350W, 2개 합산 0.7kW',
    itPowerKw: '서버 1대가 사용하는 전체 IT 전력 약 10.2 kW',
    systemTdp: '서버 1대 전체 설계 전력 약 10.2kW 기준',
    coolingType: '팬으로 공기를 순환시켜 냉각하는 공랭식',
  },
  '2_NVIDIA DGX H200': {
    specification: 'Hopper 세대 H200(141GB) GPU 8개 + NVSwitch 4개 일체형 서버',
    systemUnit: '독립 서버 1대 단위',
    gpuConfigUnit: '서버 1대에 GPU 8개 장착',
    vramSpec: 'GPU 1개당 141GB, 8개 합산 총 1,128GB HBM3e 메모리',
    cpuCount: '서버 1대에 CPU 2개 장착',
    systemRam: 'CPU 작업용 시스템 메모리 총 2TB DDR5',
    gpuInterconnect: '4세대 NVLink와 스위치 4개로 GPU끼리 고속 연결',
    hbmBandwidth: 'GPU 1개가 메모리와 초당 4.8TB 속도로 데이터 전송',
    nvlinkScaleUp: 'GPU 1개당 초당 900GB, 서버 전체 합산 초당 3.7TB 전송 속도',
    externalNetwork:
      '400Gb급 고속 네트워크 포트 8개 + 데이터 처리 장치(DPU) 2개로 외부 연결',
    clusterNetwork: 'InfiniBand 또는 Spectrum 이더넷 고속 통신망 선택',
    storageArchitecture:
      '운영체제용 1.92TB SSD 2개(이중화 백업) + 데이터용 3.84TB SSD 8개',
    gpuTdp: 'GPU 1개당 700W, 8개 합산 5.6kW',
    cpuTdp: 'CPU 1개당 350W, 2개 합산 0.7kW',
    itPowerKw: '서버 1대가 사용하는 전체 IT 전력 약 10.2 kW',
    systemTdp: '서버 1대 전체 설계 전력 약 10.2kW 기준',
    coolingType: '팬으로 공기를 순환시켜 냉각하는 공랭식',
  },
  '3_NVIDIA DGX GB200': {
    specification: 'Grace CPU + Blackwell GPU 슈퍼칩 2개 탑재 수랭식 트레이',
    systemUnit: '연산 트레이 1대 단위',
    gpuConfigUnit: '트레이 1대에 GPU 4개 + Grace CPU 2개 장착',
    vramSpec: 'GPU 1개당 186GB, 4개 합산 총 744GB HBM3e 메모리',
    cpuCount: '트레이 1대에 Grace CPU 2개 장착',
    systemRam: '72 Arm 코어, CPU당 960GB씩 총 1.92TB LPDDR5X 메모리',
    gpuInterconnect: '5세대 NVLink 기반 NVL72 기본 구성 단위로 72-GPU 랙을 고속 연결',
    hbmBandwidth: 'GPU 1개가 메모리와 초당 8.0TB 속도로 데이터 전송',
    nvlinkScaleUp: 'GPU 1개당 양방향 초당 1.8TB 전송 속도',
    externalNetwork:
      '400Gb급 네트워크 포트 4개 + 데이터 처리 장치(DPU) 2개, 랙 구성에 따라 상이',
    clusterNetwork: 'InfiniBand 또는 Spectrum-X 이더넷 고속 통신망 선택',
    storageArchitecture:
      '운영체제용 1.92TB M.2 SSD 1개 + 데이터용 3.84TB E1.S SSD 4개, RAID0 구성',
    gpuTdp: 'GPU 1개당 1,200W, 4개 합산 4.8kW',
    cpuTdp: 'CPU 1개당 300W, 2개 합산 0.6kW',
    itPowerKw: '트레이 1대가 사용하는 전체 IT 전력 약 6.7 kW',
    systemTdp: '트레이 1대 약 6.7kW로 120kW를 18대 트레이에 정적부하 배분한 기준, 설계 상한 135kW',
    coolingType: '칩 냉각판에 액체를 순환시켜 냉각하는 직접 수랭식',
  },
  '4_NVIDIA DGX GB300': {
    specification: 'Blackwell Ultra 세대 GB300 GPU 4개 탑재 수랭식 트레이',
    systemUnit: '연산 트레이 1대 단위',
    gpuConfigUnit: '트레이 1대에 GPU 4개 + Grace CPU 2개 장착',
    vramSpec: 'GPU 1개당 288GB, 4개 합산 총 1,152GB HBM3e 메모리',
    cpuCount: '트레이 1대에 Grace CPU 2개 장착',
    systemRam: '72 Arm 코어, CPU당 960GB씩 총 1.92TB LPDDR5X 메모리',
    gpuInterconnect: '5세대 NVLink 기반 NVL72 기본 구성 단위로 72-GPU 랙을 고속 연결',
    hbmBandwidth: 'GPU 1개가 메모리와 초당 8.0TB 속도로 데이터 전송',
    nvlinkScaleUp: 'GPU 1개당 양방향 초당 1.8TB 전송 속도',
    externalNetwork:
      '800Gb급 네트워크 포트 4개 + 데이터 처리 장치(DPU) 1~2개, 랙 구성에 따라 상이',
    clusterNetwork: '800Gb급 InfiniBand 또는 Spectrum-X 이더넷 선택',
    storageArchitecture:
      '운영체제용 1.92TB M.2 SSD 1개 + 데이터용 3.84TB E1.S SSD 4개, RAID0 구성',
    gpuTdp: 'GPU 1개당 1,400W, 4개 합산 5.6kW',
    cpuTdp: 'CPU 1개당 300W, 2개 합산 0.6kW',
    itPowerKw: '트레이 1대가 사용하는 전체 IT 전력 약 7.5 kW',
    systemTdp: '트레이 1대 약 7.5kW로 135kW를 18대 트레이에 정적부하 배분한 기준, 설계 상한 142kW',
    coolingType: '칩 냉각판에 액체를 순환시켜 냉각하는 직접 수랭식',
  },
  '5_NVIDIA DGX GB200 NVL72': {
    specification: '연산 트레이 18개 + 스위치 9개로 묶은 72-GPU 통합 랙',
    systemUnit: '통합 랙 1개 단위',
    gpuConfigUnit: '랙 1개에 GPU 72개 장착',
    vramSpec: 'GPU 1개당 186GB, 72개 합산 총 13.4TB HBM3e 메모리',
    cpuCount: '랙 1개에 Grace CPU 36개 장착',
    systemRam: '2,592 Arm 코어, 랙 전체 시스템 메모리 총 17TB LPDDR5X',
    gpuInterconnect: '5세대 NVLink로 GPU 72개를 단일 NVLink 도메인 망으로 고속 연결',
    hbmBandwidth: 'GPU 1개가 메모리와 초당 8.0TB 속도로 데이터 전송',
    nvlinkScaleUp: 'GPU 1개당 초당 1.8TB, 랙 전체 합산 초당 130TB 전송 속도',
    externalNetwork:
      '400Gb급 네트워크 포트 72개 + 데이터 처리 장치(DPU) 36개, 랙 구성에 따라 상이',
    clusterNetwork: 'InfiniBand 또는 Spectrum-X 이더넷 고속 통신망 선택',
    storageArchitecture:
      '운영체제용 1.92TB SSD 18개 + 데이터용 3.84TB SSD 72개, RAID0 구성',
    gpuTdp: 'GPU 1개당 1,200W, 72개 합산 86.4kW',
    cpuTdp: 'CPU 1개당 300W, 36개 합산 10.8kW',
    itPowerKw: '랙 1개가 사용하는 최대 IT 전력 약 135.0 kW',
    systemTdp: '랙 1개 기준 약 120kW, 설계 상한 135kW',
    coolingType: '칩 냉각판에 액체를 순환시켜 냉각하는 직접 수랭식',
  },
  '6_NVIDIA DGX GB300 NVL72': {
    specification: 'GB300 GPU 72개 + Grace CPU 36개 최상위 통합 랙',
    systemUnit: '통합 랙 1개 단위',
    gpuConfigUnit: '랙 1개에 GPU 72개 장착',
    vramSpec: 'GPU 1개당 288GB, 72개 합산 총 20.7TB HBM3e 메모리',
    cpuCount: '랙 1개에 Grace CPU 36개 장착',
    systemRam: '2,592 Arm 코어, 랙 전체 시스템 메모리 총 17TB LPDDR5X',
    gpuInterconnect: '5세대 NVLink로 GPU 72개를 단일 NVLink 도메인 망으로 고속 연결',
    hbmBandwidth: 'GPU 1개가 메모리와 초당 8.0TB 속도로 데이터 전송',
    nvlinkScaleUp: 'GPU 1개당 초당 1.8TB, 랙 전체 합산 초당 130TB 전송 속도',
    externalNetwork:
      '800Gb급 네트워크 포트 72개 + 데이터 처리 장치(DPU) 18~36개, 랙 구성에 따라 상이',
    clusterNetwork: '800Gb급 InfiniBand 또는 Spectrum-X 이더넷 선택',
    storageArchitecture:
      '운영체제용 1.92TB SSD 18개 + 데이터용 3.84TB SSD 72개, RAID0 구성',
    gpuTdp: 'GPU 1개당 1,400W, 72개 합산 100.8kW',
    cpuTdp: 'CPU 1개당 300W, 36개 합산 10.8kW',
    itPowerKw: '랙 1개가 사용하는 최대 IT 전력 약 142.0 kW',
    systemTdp: '랙 1개 기준 약 135kW, 설계 상한 142kW',
    coolingType: '칩 냉각판에 액체를 순환시켜 냉각하는 직접 수랭식',
  },
  '7_OEM HGX H100': {
    specification: 'Dell·Supermicro 제조 H100 GPU 8개 + NVSwitch 범용 서버',
    systemUnit: '독립 서버 1대 단위',
    gpuConfigUnit: 'Dell 6U / Supermicro 8U 서버 1대에 GPU 8개 장착',
    vramSpec: 'GPU 1개당 80GB, 8개 합산 총 640GB HBM3 메모리',
    cpuCount: '서버 1대에 CPU 2개 장착',
    systemRam: '듀얼 Intel Xeon 기반 최대 8TB 확장 가능, DDR5',
    gpuInterconnect: '4세대 NVLink와 스위치 4개로 GPU끼리 고속 연결',
    hbmBandwidth: 'GPU 1개가 메모리와 초당 3.35TB 속도로 데이터 전송',
    nvlinkScaleUp: 'GPU 1개당 초당 900GB, 서버 전체 합산 초당 3.7TB 전송 속도',
    externalNetwork: '400Gb급 네트워크 카드 최대 8개, GPU 직접 통신(RDMA) 지원',
    clusterNetwork: 'InfiniBand 또는 400GbE 이더넷 중 선택 구성하며 정확한 패브릭은 고객이 지정 가능',
    storageArchitecture:
      'Dell 8~16개 / Supermicro 핫스왑 최대 19개 NVMe SSD 구성',
    gpuTdp: 'GPU 1개당 700W, 8개 합산 5.6kW',
    cpuTdp: 'CPU 1개당 350W, 2개 합산 0.7kW',
    itPowerKw: '서버 1대가 사용하는 전체 IT 전력 약 10.2 kW',
    systemTdp: '서버 1대 약 7~10.2kW로 OEM 구성·GPU power cap에 따라 상이, 정확한 최대치는 SKU 확인 필요',
    coolingType: '팬으로 공기를 순환시켜 냉각하는 공랭식',
  },
  '8_OEM HGX H200': {
    specification: 'Dell·Supermicro 제조 H200 GPU 8개 + NVSwitch 범용 서버',
    systemUnit: '독립 서버 1대 단위',
    gpuConfigUnit: 'Dell 6U / Supermicro 8U 서버 1대에 GPU 8개 장착',
    vramSpec: 'GPU 1개당 141GB, 8개 합산 총 1,128GB HBM3e 메모리',
    cpuCount: '서버 1대에 CPU 2개 장착',
    systemRam: '듀얼 Intel Xeon 기반 최대 8TB 확장 가능, DDR5',
    gpuInterconnect: '4세대 NVLink와 스위치 4개로 GPU끼리 고속 연결',
    hbmBandwidth: 'GPU 1개가 메모리와 초당 4.8TB 속도로 데이터 전송',
    nvlinkScaleUp: 'GPU 1개당 초당 900GB, 서버 전체 합산 초당 3.7TB 전송 속도',
    externalNetwork: '400Gb급 네트워크 카드 최대 8개, GPU 직접 통신(RDMA) 지원',
    clusterNetwork: 'InfiniBand 또는 400GbE 이더넷 중 선택 구성하며 정확한 패브릭은 고객이 지정 가능',
    storageArchitecture:
      'Dell 8~16개 / Supermicro 핫스왑 최대 19개 NVMe SSD 구성',
    gpuTdp: 'GPU 1개당 700W, 8개 합산 5.6kW',
    cpuTdp: 'CPU 1개당 350W, 2개 합산 0.7kW',
    itPowerKw: '서버 1대가 사용하는 전체 IT 전력 약 10.2 kW',
    systemTdp: '서버 1대 약 7~10.2kW로 OEM 구성·GPU power cap에 따라 상이, 정확한 최대치는 SKU 확인 필요',
    coolingType: '팬으로 공기를 순환시켜 냉각하는 공랭식',
  },
  '9_OEM HGX GB200': {
    specification: 'Dell·Supermicro 1U 수랭식 GB200 4-GPU 서버 노드',
    systemUnit: '1U 서버 노드 1대 단위',
    gpuConfigUnit: '1U 노드 1대에 GPU 4개 + Grace CPU 2개 장착',
    vramSpec: 'GPU 1개당 186GB, 4개 합산 총 744GB HBM3e 메모리',
    cpuCount: '노드 1대에 Grace CPU 2개 장착',
    systemRam: '72 Arm 코어, 시스템 메모리 총 1.92TB LPDDR5X',
    gpuInterconnect: '5세대 NVLink 기반 NVL72 기본 구성 단위로 72-GPU 랙을 고속 연결',
    hbmBandwidth: 'GPU 1개가 메모리와 초당 8.0TB 속도로 데이터 전송',
    nvlinkScaleUp: 'GPU 1개당 양방향 초당 1.8TB 전송 속도',
    externalNetwork: '400Gb급 네트워크 포트 4개 + DPU 최대 2개, Supermicro 기준',
    clusterNetwork: 'InfiniBand 또는 Spectrum-X 이더넷 중 선택 구성하며 정확한 패브릭은 고객이 지정 가능',
    storageArchitecture:
      '운영체제용 1.92TB M.2 SSD 1개 + 데이터용 E1.S SSD 최대 8개, OEM 구성에 따라 상이',
    gpuTdp: 'GPU 1개당 1,200W, 4개 합산 4.8kW',
    cpuTdp: 'CPU 1개당 300W, 2개 합산 0.6kW',
    itPowerKw: '노드 1대가 사용하는 전체 IT 전력 약 6.7 kW',
    systemTdp: '노드 1대 약 6.7kW로 120kW를 18대 트레이에 정적부하 배분한 기준, 설계 상한은 트레이당 약 7.5kW',
    coolingType: '칩 냉각판에 액체를 순환시켜 냉각하는 직접 수랭식',
  },
  '10_OEM HGX GB300': {
    specification: 'Dell·Supermicro 수랭식 GB300 4-GPU 연산 트레이',
    systemUnit: '연산 트레이 1대 단위',
    gpuConfigUnit: '트레이 1대에 GPU 4개 + Grace CPU 2개 장착',
    vramSpec: 'GPU 1개당 288GB, 4개 합산 총 1,152GB HBM3e 메모리',
    cpuCount: '트레이 1대에 Grace CPU 2개 장착',
    systemRam: '72 Arm 코어, 시스템 메모리 총 1.92TB LPDDR5X',
    gpuInterconnect: '6세대 NVLink 표기, NVL72 기본 구성 단위로 72-GPU 랙을 고속 연결',
    hbmBandwidth: 'GPU 1개가 메모리와 초당 8.0TB 속도로 데이터 전송',
    nvlinkScaleUp: 'GPU 1개당 양방향 초당 1.8TB 전송 속도',
    externalNetwork: '최대 800Gb급 ConnectX-8 지원, 정확한 NIC 개수는 랙·OEM 구성에 따라 상이',
    clusterNetwork: '800Gb급 InfiniBand 또는 Spectrum-X 이더넷 중 선택하며 정확한 패브릭은 고객이 지정 가능',
    storageArchitecture:
      '운영체제용 1.92TB SSD 1개 + 데이터용 SSD 4~8개 + 외부 공유 스토리지, OEM 구성에 따라 상이',
    gpuTdp: 'GPU 1개당 1,400W, 4개 합산 5.6kW',
    cpuTdp: 'CPU 1개당 300W, 2개 합산 0.6kW',
    itPowerKw: '트레이 1대가 사용하는 전체 IT 전력 약 7.5 kW',
    systemTdp: '트레이 1대 약 7.5kW로 135kW를 18대 트레이에 정적부하 배분한 기준, 설계 상한은 트레이당 약 7.9kW',
    coolingType: '칩 냉각판에 액체를 순환시켜 냉각하는 직접 수랭식',
  },
  '11_OEM HGX GB200 NVL72': {
    specification: 'Dell·Supermicro 통합 72-GPU 수랭식 GB200 랙',
    systemUnit: '통합 랙 1개 단위',
    gpuConfigUnit: '랙 1개에 GPU 72개 장착',
    vramSpec: 'GPU 1개당 186GB, 72개 합산 총 13.4TB HBM3e 메모리',
    cpuCount: '랙 1개에 Grace CPU 36개 장착',
    systemRam: '2,592 Arm 코어, 랙 전체 시스템 메모리 총 17TB LPDDR5X',
    gpuInterconnect: '5세대 NVLink로 GPU 72개를 단일 NVLink 도메인 망으로 고속 연결',
    hbmBandwidth: 'GPU 1개가 메모리와 초당 8.0TB 속도로 데이터 전송',
    nvlinkScaleUp: 'GPU 1개당 초당 1.8TB, 랙 전체 합산 초당 130TB 전송 속도',
    externalNetwork: '트레이당 400Gb급 네트워크 포트 4개, Supermicro 기준이며 랙 패브릭 구성에 따라 조정 가능',
    clusterNetwork: 'InfiniBand 또는 Spectrum-X 이더넷 중 선택 구성하며 정확한 패브릭은 고객이 지정 가능',
    storageArchitecture:
      '운영체제용 1.92TB SSD 18개 + 트레이별 최대 8개 SSD + 외부 공유 스토리지, OEM 구성에 따라 상이',
    gpuTdp: 'GPU 1개당 1,200W, 72개 합산 86.4kW',
    cpuTdp: 'CPU 1개당 300W, 36개 합산 10.8kW',
    itPowerKw: '랙 1개가 사용하는 최대 IT 전력 약 135.0 kW',
    systemTdp: '랙 1개 기준 약 120kW, 설계 상한 135kW',
    coolingType: '칩 냉각판에 액체를 순환시켜 냉각하는 직접 수랭식',
  },
  '12_OEM HGX GB300 NVL72': {
    specification: 'Dell·Supermicro 통합 72-GPU 수랭식 GB300 랙',
    systemUnit: '통합 랙 1개 단위',
    gpuConfigUnit: '랙 1개에 GPU 72개 장착',
    vramSpec: 'GPU 1개당 288GB, 72개 합산 총 20.7TB HBM3e 메모리',
    cpuCount: '랙 1개에 Grace CPU 36개 장착',
    systemRam: '2,592 Arm 코어, 랙 전체 시스템 메모리 총 17TB LPDDR5X',
    gpuInterconnect: '5세대 NVLink로 GPU 72개를 단일 NVLink 도메인 망으로 고속 연결',
    hbmBandwidth: 'GPU 1개가 메모리와 초당 8.0TB 속도로 데이터 전송',
    nvlinkScaleUp: 'GPU 1개당 초당 1.8TB, 랙 전체 합산 초당 130TB 전송 속도',
    externalNetwork: '최대 800Gb급 ConnectX-8 지원, Supermicro 기준이며 랙 패브릭 구성에 따라 조정 가능',
    clusterNetwork: '800Gb급 InfiniBand 또는 Spectrum-X 이더넷 중 선택하며 정확한 패브릭은 고객이 지정 가능',
    storageArchitecture:
      '운영체제용 1.92TB SSD 18개 + 트레이별 4~8개 SSD + 외부 공유 스토리지, OEM 구성에 따라 상이',
    gpuTdp: 'GPU 1개당 1,400W, 72개 합산 100.8kW',
    cpuTdp: 'CPU 1개당 300W, 36개 합산 10.8kW',
    itPowerKw: '랙 1개가 사용하는 최대 IT 전력 약 142.0 kW',
    systemTdp: '랙 1개 기준 약 135kW, 설계 상한 135kW이며 IT 전력 기준 142kW 병행 확인',
    coolingType: '칩 냉각판에 액체를 순환시켜 냉각하는 직접 수랭식',
  },
};
