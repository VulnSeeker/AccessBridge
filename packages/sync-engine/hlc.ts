// A production-ready Hybrid Logical Clock
export class HLC {
  private physicalTime: number;
  private logicalTime: number;
  private readonly nodeId: string;

  constructor(nodeId: string) {
    this.nodeId = nodeId;
    this.physicalTime = Date.now();
    this.logicalTime = 0;
  }

  // Generate a new HLC timestamp
  public now(): string {
    const currentPhysical = Date.now();

    if (currentPhysical > this.physicalTime) {
      this.physicalTime = currentPhysical;
      this.logicalTime = 0;
    } else {
      this.logicalTime += 1;
    }

    return `${this.physicalTime}:${this.logicalTime.toString().padStart(4, '0')}:${this.nodeId}`;
  }

  // Update clock based on a remote HLC (e.g., from the server)
  public receive(remoteHlc: string) {
    const [remotePhysicalStr, remoteLogicalStr] = remoteHlc.split(':');
    const remotePhysical = parseInt(remotePhysicalStr, 10);
    const remoteLogical = parseInt(remoteLogicalStr, 10);
    const currentPhysical = Date.now();

    if (currentPhysical > this.physicalTime && currentPhysical > remotePhysical) {
      this.physicalTime = currentPhysical;
      this.logicalTime = 0;
    } else if (remotePhysical > this.physicalTime) {
      this.physicalTime = remotePhysical;
      this.logicalTime = remoteLogical + 1;
    } else if (this.physicalTime > remotePhysical) {
      this.logicalTime += 1;
    } else {
      this.logicalTime = Math.max(this.logicalTime, remoteLogical) + 1;
    }
  }
}
