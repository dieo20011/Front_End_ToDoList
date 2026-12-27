import { CommonModule } from '@angular/common';
import { Component, Inject, OnInit } from '@angular/core';
import {
  ReactiveFormsModule,
  FormsModule,
  FormBuilder,
  FormGroup,
  Validators,
} from '@angular/forms';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzFormModule } from 'ng-zorro-antd/form';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { NzUploadChangeParam, NzUploadModule, NzUploadFile } from 'ng-zorro-antd/upload';
import { NzMessageModule, NzMessageService } from 'ng-zorro-antd/message';
import { AuthApiService } from '../../../core/service/auth.service';
import { whitespaceValidator } from '../../../shared/util/white-space.validator';
import { NZ_MODAL_DATA, NzModalRef } from 'ng-zorro-antd/modal';

@Component({
  selector: 'app-user-update-info',
  imports: [
    ReactiveFormsModule,
    FormsModule,
    CommonModule,
    // NgModule
    NzIconModule,
    NzFormModule,
    NzInputModule,
    NzSelectModule,
    NzButtonModule,
    NzUploadModule,
    NzMessageModule,
  ],
  templateUrl: './user-update-info.component.html',
  styleUrl: './user-update-info.component.scss',
})
export class UserUpdateInfoComponent implements OnInit {
  form!: FormGroup;
  avatarFile: File | null = null;
  avatarPreview: string | null = null;
  isUploading = false;

  constructor(
    private readonly fb: FormBuilder,
    private readonly _nzModalRef: NzModalRef,
    @Inject(NZ_MODAL_DATA)
    public id: string,
    private readonly _authSvc: AuthApiService,
    private readonly _message: NzMessageService
  ) {
    this.form = this.fb.group({
      fullname: ['', [Validators.required, whitespaceValidator]],
      username: ['', [Validators.required, whitespaceValidator]],
      email: ['', [Validators.required, whitespaceValidator, Validators.email]],
      avatar: [null],
    });
  }
  ngOnInit(): void {
    this._authSvc.getMe(this.id).subscribe((resp) => {
      if(resp.status) {
        this.form.patchValue(resp.data);
        // Set avatar preview if exists
        if (resp.data.avatar) {
          this.avatarPreview = resp.data.avatar;
        }
      }
    });
  }

  update(): void {
    if (this.isUploading) {
      this._message.warning('Please wait for the current upload to complete');
      return;
    }

    if (this.form.invalid) {
      this._message.error('Please fill in all required fields correctly');
      return;
    }

    const formData = new FormData();
    formData.append('fullname', this.form.get('fullname')?.value?.trim() || '');
    formData.append('username', this.form.get('username')?.value?.trim() || '');
    formData.append('email', this.form.get('email')?.value?.trim() || '');
    
    if (this.avatarFile) {
      formData.append('avatarFile', this.avatarFile);
    }

    this.isUploading = true;
    this._authSvc.updateUserInfoWithAvatar(this.id, formData).subscribe({
      next: (resp) => {
        if (resp.status) {
          this._message.success('Profile updated successfully');
          this._nzModalRef.close(true);
        } else {
          this._message.error('Failed to update profile');
        }
        this.isUploading = false;
      },
      error: (error) => {
        console.error('Update profile error:', error);
        this._message.error('Failed to update profile');
        this.isUploading = false;
      }
    });
  }
  
  onDestroyModal(): void {
    this._nzModalRef.destroy();
  }

  // Image upload methods
  beforeUpload = (file: NzUploadFile): boolean => {
    const isImage = file.type?.startsWith('image/');
    if (!isImage) {
      this._message.error('You can only upload image files!');
      return false;
    }
    const isLt2M = (file.size || 0) / 1024 / 1024 < 2;
    if (!isLt2M) {
      this._message.error('Image must be smaller than 2MB!');
      return false;
    }
    return false; // Prevent automatic upload
  };

  handleImageChange = (info: NzUploadChangeParam): void => {
    if (info.file && info.file.originFileObj) {
      this.avatarFile = info.file.originFileObj;
      this.previewImage(this.avatarFile);
    }
  };

  private previewImage(file: File): void {
    const reader = new FileReader();
    reader.onload = (e: ProgressEvent<FileReader>): void => {
      if (e.target?.result) {
        this.avatarPreview = e.target.result as string;
      }
    };
    reader.readAsDataURL(file);
  }

  removeImage(): void {
    this.avatarFile = null;
    this.avatarPreview = null;
    this.form.patchValue({ avatar: null });
  }
}
