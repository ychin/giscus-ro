// giscus-ro: shown in place of the comment box in read-only mode.
import { MarkGithubIcon } from '@primer/octicons-react';
import useTranslation from 'next-translate/useTranslation';

interface ICommentOnGitHubButtonProps {
  url: string;
}

export default function CommentOnGitHubButton({ url }: ICommentOnGitHubButtonProps) {
  // Uses next-translate directly so that the upstream locale files don't need
  // the extra key; locales without `commentOnGitHub` fall back to English.
  const { t } = useTranslation('common');

  return (
    <div className="gsc-comment-on-github flex justify-end">
      <a
        className="btn btn-primary inline-flex items-center rounded-md border hover:no-underline"
        href={url}
        target="_blank"
        rel="noreferrer noopener nofollow"
      >
        <MarkGithubIcon className="mr-2" fill="currentColor" />{' '}
        {t('commentOnGitHub', null, { default: 'Comment on GitHub' })}
      </a>
    </div>
  );
}
