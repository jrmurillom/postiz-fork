import { Metadata } from 'next';
import { isGeneralServerSide } from '@gitroom/helpers/utils/is.general.server.side';
import { NavigatePreviewClient } from '@gitroom/frontend/components/preview/navigate.preview.client';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: `${isGeneralServerSide() ? 'Postiz' : 'Gitroom'} Navigate`,
  description: '',
};

export default async function NavigatePage(props: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await props.params;
  return <NavigatePreviewClient id={id} />;
}
