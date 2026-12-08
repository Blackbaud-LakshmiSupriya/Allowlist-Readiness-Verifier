import type { FeatureConfig } from '../types';

/**
 * Section-only story 4017673 — Section "Social Summary / Social Summary Updated" (Tab: Social Summary)
 * from Blackbaud.AppFx.WealthPoint.Catalog\WealthInformation.Page.xml. Written by hand: the generator
 * only builds configs from action stories.
 *
 * Section Visible = Page.Fields!HASSOCIALINFORMATION (a WPSOCIAL row exists for the constituent);
 * its caption expression resolves to "Social media summary" (or "... updated <date>" when
 * WEALTH.SOCIALMEDIADATE is set). Records are local-DB test data from test-data-forge.
 */
export const wealthAndRatingsPageSocialSummary: FeatureConfig = {
  key: 'wealth-and-ratings-page-social-summary',
  title: 'Wealth and Ratings Page — Social Summary section',
  specFile: 'Blackbaud.AppFx.WealthPoint.Catalog\\WealthInformation.Page.xml',
  page: { id: 'a6c2fffb-2df0-44c9-8238-2ae74443f1de', name: 'Wealth and Ratings Page' },
  records: {
    positive: { id: '7dfb96b5-1c81-4bfd-a2ed-16a2a3acf761', label: 'Benjamin Aertker 8-10000073 (has WPSOCIAL row)' },
    negative: { id: 'cc2fe6e2-92dd-4d5b-897d-056a680eaea4', label: 'Dustin Walker 8-10000074 (no WPSOCIAL row)' },
  },
  tab: {
    id: '0959d4d3-4e83-411c-a020-512c0269b25b',
    caption: 'Social Summary',
  },
  section: {
    id: 'c81553a0-2419-4e72-b5c1-4b4bb16c4597',
    storyId: 4017673,
    caption: 'Social media summary',
    kind: 'data-form',
    viewFormId: '773876d2-0bd3-4a92-8180-f5a1c5027a15',
    expectedFields: ['Source', 'Full name', 'Gender', 'Location', 'Occupation', 'Company'],
  },
  actions: [],
};
