import type { ComponentType } from 'react';
import { lazy } from 'react';
import type { ModuleRoute } from '@/platform/router/types';
import { MEDIA_PERMISSIONS } from '../permissions';

const DashboardMedia = lazy(() =>
  import('../DashboardMedia').then((m) => ({ default: m.DashboardMedia })),
);

const UploadPage = lazy(() => import('@/modules/media/pages/Upload'));
const GalleryPage = lazy(() => import('@/modules/media/pages/Gallery'));
const AssetsPage = lazy(() => import('@/modules/media/pages/Assets'));
const CmsPage = lazy(() => import('@/modules/media/pages/CmsPage'));
const SeoPage = lazy(() => import('@/modules/media/pages/SeoPage'));
const ManifestPage = lazy(() => import('@/modules/media/pages/ManifestPage'));
const PendingAssetsPage = lazy(
  () => import('@/modules/media/pages/PendingAssetsPage'),
);

export const mediaRoutes: ModuleRoute[] = [
  {
    path: '',
    label: 'Dashboard Mídia',
    element: DashboardMedia as unknown as ComponentType,
    requiredPermissions: [MEDIA_PERMISSIONS.dashboardRead],
    icon: 'Image',
  },
  {
    path: 'upload',
    label: 'Upload',
    element: UploadPage as unknown as ComponentType,
    requiredPermissions: [MEDIA_PERMISSIONS.uploadManage],
    icon: 'Upload',
  },
  {
    path: 'gallery',
    label: 'Galeria',
    element: GalleryPage as unknown as ComponentType,
    requiredPermissions: [MEDIA_PERMISSIONS.galleryManage],
    icon: 'LayoutGrid',
  },
  {
    path: 'assets',
    label: 'Ativos',
    element: AssetsPage as unknown as ComponentType,
    requiredPermissions: [MEDIA_PERMISSIONS.assetsRead],
    icon: 'FileImage',
  },
  {
    path: 'cms',
    label: 'CMS Enterprise',
    element: CmsPage as unknown as ComponentType,
    requiredPermissions: [MEDIA_PERMISSIONS.cmsManage],
    icon: 'FileText',
  },
  {
    path: 'seo',
    label: 'SEO Intelligence',
    element: SeoPage as unknown as ComponentType,
    requiredPermissions: [MEDIA_PERMISSIONS.seoManage],
    icon: 'Search',
  },
  {
    path: 'pending',
    label: 'Reconciliação MIDAS',
    element: PendingAssetsPage as unknown as ComponentType,
    requiredPermissions: [MEDIA_PERMISSIONS.assetsWrite],
    icon: 'ScanSearch',
  },
  {
    path: 'manifest',
    label: 'CSV & Manifest Studio',
    element: ManifestPage as unknown as ComponentType,
    requiredPermissions: [MEDIA_PERMISSIONS.manifestManage],
    icon: 'FileSpreadsheet',
  },
];
