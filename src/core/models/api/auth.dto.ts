export interface LoginDto {
  username: string;
  password: string;
}

export interface RegistrationDto extends LoginDto {
  fullname: string;
  email: string;
}

export interface ChallengeDto {
  challengeId: string;
}

export interface PasswordChangeDto {
  oldPassword: string;
  newPassword: string;
}
