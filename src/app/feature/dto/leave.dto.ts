export interface LeaveRequestDto {
  start: string;
  end: string;
  kind: string;
}

export interface LeaveDto extends LeaveRequestDto {
  id: string;
}
