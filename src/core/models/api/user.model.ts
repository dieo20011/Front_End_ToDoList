export interface UserProfile {
    token: string;
}

export interface UserInfoRespone {
    id: string;
    fullname: string;
    username: string;
    email: string;
    avatar?: string;
}