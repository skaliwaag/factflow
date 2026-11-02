// FactFlow modules/legal-record/data.js
// Static dataset shipped inside the extension. No remote code, no lookups
// leave the browser. Edit here, then run: node tools/validate-data.mjs
//
// Rules (full policy in docs/DATA_POLICY.md):
//   - Court outcomes only. Allegations, investigations, and lawsuits over
//     government policy do not belong here.
//   - Every record needs at least one source and a "verified" date.
//   - Categories describe legal status, never moral judgment.
//   - Include the subject's stated position on every record.
//   - Dates may be YYYY, YYYY-MM, or YYYY-MM-DD. Use only the precision you can source.

(function () {
  const FF = (window.FF = window.FF || {});
  FF.data = FF.data || {};

  FF.data.legalRecord = {
    schemaVersion: 1,
    datasetVersion: '2026.09.24',
    correctionsUrl: null, // set to a public issue tracker before release

    // Display order matters: most legally serious first.
    categories: [
      { id: 'criminal-conviction', label: 'Criminal convictions',
        plain: 'A jury or judge found him guilty of a crime.' },
      { id: 'civil-liability', label: 'Civil liability',
        plain: 'A court or jury found him legally responsible in a lawsuit. This is not a criminal conviction.' },
      { id: 'contempt', label: 'Contempt of court',
        plain: 'A judge found he violated a court order.' },
      { id: 'admission', label: 'Admissions in court agreements',
        plain: 'He admitted specific conduct in a signed legal agreement.' },
      { id: 'settlement', label: 'Settlements without admission',
        plain: 'He paid to end a lawsuit without admitting wrongdoing.' },
      { id: 'entity', label: 'Convictions of his companies',
        plain: 'Companies he owns were convicted. He was not charged personally.' },
      { id: 'dismissed', label: 'Criminal charges dismissed',
        plain: 'Charges ended without a verdict. A dismissal is not an acquittal or a conviction.' },
    ],

    statuses: {
      'final':     'Final',
      'on-appeal': 'On appeal',
      'closed':    'Closed',
      'review':    'Status unverified',
    },

    people: [
      {
        id: 'donald-j-trump',
        name: 'Donald J. Trump',
        aliases: ['Donald Trump', 'Donald John Trump', 'President Trump', 'Donald J Trump'],
        shortAliases: ['Trump'],
        fecCandidateId: 'P80001571',
        records: [

          // ── CRIMINAL CONVICTIONS ────────────────────────────────────────
          {
            id: 'ny-falsifying-records-2024',
            category: 'criminal-conviction',
            title: 'Manhattan criminal case (falsifying business records)',
            caseName: 'People v. Donald J. Trump',
            court: 'New York Supreme Court, New York County',
            summary: 'A Manhattan jury found him guilty of 34 felony counts of falsifying business records to conceal a $130,000 hush money payment to adult film actor Stormy Daniels before the 2016 election. It was the only one of his four criminal cases to reach trial.',
            outcome: 'Guilty on all 34 counts. Sentenced to an unconditional discharge: the conviction stays on his record, with no jail, probation, or fine.',
            response: 'Trump denies the affair allegation and any wrongdoing, calls the case politically motivated, and is appealing.',
            status: 'on-appeal',
            statusNote: 'The conviction stands while his state appeal continues. A federal court has repeatedly refused to move or erase it.',
            history: [
              ['2023-03-30', 'Indicted by a Manhattan grand jury.'],
              ['2024-05-30', 'Jury returns guilty verdicts on all 34 counts.'],
              ['2025-01-10', 'Sentenced to an unconditional discharge, ten days before his second inauguration.'],
              ['2025-10-27', 'Files his appeal with the Appellate Division, First Department, arguing federal preemption and presidential immunity.'],
              ['2026-08-28', 'A federal judge again rejects his immunity-based bid to undo the conviction.'],
            ],
            sources: [
              { label: 'Axios: federal judge again declines to erase the conviction (Aug. 2026)', url: 'https://www.axios.com/2026/08/28/trump-hush-money-conviction-appeal' },
              { label: 'Fortune/AP: appeal filed in state court (Oct. 2025)', url: 'https://www.fortune.com/2025/10/28/donald-trump-hush-money-trial-conviction-felony-politics-law-manhattan-district-attorney-office' },
              { label: 'Courthouse News: federal removal bid (Feb. 2026)', url: 'https://courthousenews.com/new-york-judge-excoriates-trumps-timing-in-bid-to-scrap-hush-money-conviction/' },
            ],
            verified: '2026-09-24',
          },

          // ── CIVIL LIABILITY ─────────────────────────────────────────────
          {
            id: 'carroll-2022-sexual-abuse-defamation',
            category: 'civil-liability',
            title: 'E. Jean Carroll: sexual abuse and defamation ($5 million)',
            caseName: 'Carroll v. Trump (second lawsuit, filed 2022)',
            court: 'U.S. District Court, Southern District of New York',
            summary: 'A federal civil jury found him liable for sexually abusing writer E. Jean Carroll in a Manhattan department store dressing room in the mid-1990s, and for defaming her in a 2022 social media post. The jury did not find that he raped her as New York law then narrowly defined the term.',
            outcome: '$5 million in damages. Upheld on appeal and now final after the Supreme Court declined to hear it.',
            response: 'Trump denies Carroll\'s account and calls the lawsuits politically motivated.',
            status: 'final',
            history: [
              ['2023-05-09', 'Jury finds him liable for sexual abuse and defamation and awards $5 million.'],
              ['2024-12-30', 'Second Circuit panel upholds the verdict.'],
              ['2025-06', 'Full Second Circuit declines to rehear the case.'],
              ['2026-06', 'Supreme Court declines to hear his appeal.'],
              ['2026-08-17', 'Supreme Court denies his request for rehearing, leaving no further challenge.'],
            ],
            sources: [
              { label: 'SCOTUSblog: rehearing denied (Aug. 2026)', url: 'https://www.scotusblog.com/2026/08/court-turns-down-trumps-request-to-reconsider-its-refusal-to-hear-carroll-suit-against-him/' },
              { label: 'JURIST: Supreme Court declines appeal (June 2026)', url: 'https://www.jurist.org/news/2026/06/scotus-declines-trump-appeal-of-5m-e-jean-carroll-verdict/' },
              { label: 'CNBC: verdict final (Aug. 2026)', url: 'https://www.cnbc.com/2026/08/17/trump-supreme-court-e-jean-carroll.html' },
            ],
            verified: '2026-09-24',
          },
          {
            id: 'carroll-2019-defamation',
            category: 'civil-liability',
            title: 'E. Jean Carroll: defamation ($83.3 million)',
            caseName: 'Carroll v. Trump (first lawsuit, filed 2019)',
            court: 'U.S. District Court, Southern District of New York',
            summary: 'A jury awarded Carroll $83.3 million for statements he made in 2019, while president, calling her a liar after she went public with her account.',
            outcome: '$83.3 million in compensatory and punitive damages. Upheld by a unanimous appeals panel. Payment is paused while he asks the Supreme Court to review it.',
            response: 'Trump and the Justice Department argue his 2019 statements were official presidential acts protected by immunity.',
            status: 'on-appeal',
            history: [
              ['2024-01-26', 'Jury awards $83.3 million.'],
              ['2025-09-08', 'Second Circuit panel unanimously upholds the award.'],
              ['2026-04-29', 'Full Second Circuit declines to rehear the case in a split ruling.'],
              ['2026-05', 'Appeals court pauses enforcement pending Supreme Court review, on condition he posts security for interest.'],
              ['2026-07-28', 'Petitions the Supreme Court. The Justice Department files a separate petition in support.'],
            ],
            sources: [
              { label: 'Bloomberg Law: award survives appeal (Sept. 2025)', url: 'https://news.bloomberglaw.com/us-law-week/trumps-83-3-million-carroll-defamation-verdict-survives-appeal' },
              { label: 'Law360: case timeline', url: 'https://www.law360.com/real-estate-authority/cases/65eb92f14eba83792376b605/articles' },
              { label: 'Al Jazeera: Supreme Court petition (July 2026)', url: 'https://www.aljazeera.com/news/2026/7/29/trump-appeals-83-3m-e-jean-carroll-civil-verdict-to-us-supreme-court' },
            ],
            verified: '2026-09-24',
          },
          {
            id: 'ny-ag-civil-fraud',
            category: 'civil-liability',
            title: 'New York civil fraud case (inflated property values)',
            caseName: 'People of the State of New York v. Donald J. Trump et al.',
            court: 'New York Supreme Court, New York County; now before the New York Court of Appeals',
            summary: 'The New York Attorney General sued under Executive Law 63(12), alleging years of inflated asset values in financial statements given to lenders and insurers. The trial court found him, his company, and his two eldest sons liable for fraud.',
            outcome: 'The fraud finding and restrictions on running New York businesses were upheld on appeal. The roughly $500 million monetary penalty was thrown out as an excessive fine.',
            response: 'Trump calls the case politically motivated and has asked the state\'s highest court to erase the liability finding entirely.',
            status: 'on-appeal',
            statusNote: 'Both sides have appealed to the New York Court of Appeals.',
            history: [
              ['2022-09-21', 'Attorney General Letitia James files suit.'],
              ['2024-02-16', 'Judge Arthur Engoron orders about $355 million in disgorgement plus interest and bars him from leading New York companies for three years.'],
              ['2025-08-21', 'Appellate Division throws out the monetary penalty but upholds liability and the business restrictions.'],
              ['2025-09', 'The Attorney General appeals to the Court of Appeals. Trump also appeals.'],
              ['2026-04-08', 'Trump files a brief asking the Court of Appeals to dismiss the case.'],
            ],
            sources: [
              { label: 'Al Jazeera: penalty tossed, liability upheld (Aug. 2025)', url: 'https://www.aljazeera.com/amp/news/2025/8/21/new-york-appeals-court-tosses-515m-civil-fraud-penalty-against-trump' },
              { label: 'The Hill: Attorney General appeals (Sept. 2025)', url: 'https://thehill.com/regulation/court-battles/5486850-letitia-james-appeals-trump-penalty-ruling/' },
              { label: 'Courthouse News: Trump brief in Court of Appeals (April 2026)', url: 'https://courthousenews.com/trump-asks-new-yorks-top-court-to-toss-civil-fraud-judgment/' },
            ],
            verified: '2026-09-24',
          },

          // ── CONTEMPT ────────────────────────────────────────────────────
          {
            id: 'ny-gag-order-contempt-2024',
            category: 'contempt',
            title: 'Criminal contempt during the Manhattan trial',
            caseName: 'People v. Donald J. Trump',
            court: 'New York Supreme Court, New York County',
            summary: 'The trial judge found him in criminal contempt 10 times for violating a gag order that barred public statements about witnesses, jurors, and court staff.',
            outcome: 'Fined $9,000 for nine violations, then $1,000 for a tenth, the maximum per violation under state law. The judge warned that further violations could mean jail.',
            response: 'Trump argued his posts were protected political speech responding to attacks. The judge rejected that defense.',
            status: 'closed',
            history: [
              ['2024-04-30', 'Held in contempt for nine violations and fined $9,000.'],
              ['2024-05-06', 'Held in contempt a tenth time, for claiming the jury was 95% Democrats. Fined $1,000 and warned of jail.'],
            ],
            sources: [
              { label: 'NPR via OPB: tenth contempt finding (May 2024)', url: 'https://opb.org/article/2024/05/06/trump-second-gag-order-fine' },
              { label: 'CBS News: jail warning (May 2024)', url: 'https://www.cbsnews.com/news/trump-trial-gag-order-contempt' },
            ],
            verified: '2026-09-24',
          },
          {
            id: 'ny-subpoena-contempt-2022',
            category: 'contempt',
            title: 'Civil contempt for ignoring subpoenas',
            caseName: 'People of the State of New York v. Trump Organization investigation',
            court: 'New York Supreme Court, New York County',
            summary: 'During the Attorney General\'s investigation, the court held him in civil contempt for failing to comply with subpoenas for documents.',
            outcome: 'Fined a total of $110,000.',
            response: 'Not yet sourced.',
            status: 'closed',
            history: [
              ['2022-04', 'Held in civil contempt.'],
            ],
            sources: [
              { label: 'Wikipedia: NY business fraud lawsuit (summary)', url: 'https://en.wikipedia.org/wiki/New_York_business_fraud_lawsuit_against_the_Trump_Organization' },
            ],
            verified: '2026-09-24',
            needsReview: 'Replace the Wikipedia citation with the court order or contemporaneous reporting, and add his stated position.',
          },

          // ── ADMISSIONS ──────────────────────────────────────────────────
          {
            id: 'trump-foundation-2019',
            category: 'admission',
            title: 'Trump Foundation: misuse of charity funds',
            caseName: 'People of the State of New York v. Donald J. Trump et al.',
            court: 'New York Supreme Court, New York County',
            summary: 'In settlement agreements, he admitted to personally misusing Trump Foundation funds, including letting his campaign staff coordinate a 2016 veterans fundraiser held before the Iowa caucuses. The judge found he breached his fiduciary duty to the charity.',
            outcome: 'Ordered to pay $2 million to other charities. The foundation was dissolved, and he accepted restrictions on future charity work.',
            response: 'Trump called the case politically motivated harassment.',
            status: 'final',
            history: [
              ['2018-06', 'The New York Attorney General files suit.'],
              ['2019-11-07', 'Judge Saliann Scarpulla orders $2 million in damages and approves dissolving the foundation.'],
            ],
            sources: [
              { label: 'PBS NewsHour/AP (Nov. 2019)', url: 'https://www.pbs.org/newshour/politics/judge-orders-trump-to-pay-2-million-for-misusing-his-charitable-foundation' },
              { label: 'FOX 5 Atlanta/AP: admissions detail (Nov. 2019)', url: 'https://www.fox5atlanta.com/news/judge-orders-president-trump-to-pay-2m-for-charity-foundation-misuse' },
            ],
            verified: '2026-09-24',
          },

          // ── SETTLEMENTS WITHOUT ADMISSION ───────────────────────────────
          {
            id: 'trump-university-settlement',
            category: 'settlement',
            title: 'Trump University fraud lawsuits',
            caseName: 'Low v. Trump University; Cohen v. Trump; People v. Trump Entrepreneur Initiative',
            court: 'U.S. District Court, Southern District of California',
            summary: 'Former students alleged the real estate seminar program used false promises and high-pressure sales. Two class actions and a New York Attorney General suit were resolved together.',
            outcome: '$25 million settlement. He admitted no wrongdoing.',
            response: 'Trump said he settled to focus on the presidency and believed he would have won at trial.',
            status: 'final',
            history: [
              ['2017-03-31', 'Judge Gonzalo Curiel approves the settlement.'],
              ['2018-02-06', 'Ninth Circuit upholds it over an objector\'s challenge.'],
              ['2018-04-09', 'Settlement finalized.'],
            ],
            sources: [
              { label: 'ABC/AP: settlement approved, no admission (March 2017)', url: 'https://abc30.com/post/judge-approves-$25-million-trump-university-settlement/1828020/' },
              { label: 'KPBS: settlement finalized (April 2018)', url: 'https://www.kpbs.org/news/2018/04/09/judge-finalizes-25-million-trump-university' },
            ],
            verified: '2026-09-24',
            needsReview: 'Confirm the formal case names against the court docket.',
          },

          // ── COMPANY CONVICTIONS ─────────────────────────────────────────
          {
            id: 'trump-org-tax-fraud-2022',
            category: 'entity',
            title: 'Trump Organization tax fraud',
            caseName: 'People v. The Trump Corporation et al.',
            court: 'New York Supreme Court, New York County',
            summary: 'Two Trump Organization companies were convicted of a 15-year scheme to help executives avoid taxes on perks such as apartments and luxury cars. Trump himself was not charged. Former finance chief Allen Weisselberg pleaded guilty and testified.',
            outcome: 'Both companies convicted on all 17 counts, including conspiracy and falsifying business records, and fined $1.6 million, the maximum.',
            response: 'The company argued Weisselberg acted for his own benefit and vowed to appeal.',
            status: 'review',
            statusNote: 'Outcome of the company\'s appeal not yet verified.',
            history: [
              ['2022-12-06', 'Jury convicts the Trump Corporation and Trump Payroll Corp. on all 17 counts.'],
              ['2023-01-13', 'Companies fined $1.6 million.'],
            ],
            sources: [
              { label: 'PBS NewsHour/AP: verdict (Dec. 2022)', url: 'https://www.pbs.org/newshour/politics/donald-trumps-company-found-guilty-of-tax-fraud-in-scheme-hatched-by-top-executives' },
              { label: 'FOX 6/AP: verdict detail (Dec. 2022)', url: 'https://www.fox6now.com/news/donald-trumps-company-found-guilty-of-tax-fraud' },
            ],
            verified: '2026-09-24',
            needsReview: 'Verify the appeal outcome and add a sentencing source.',
          },

          // ── DISMISSED ───────────────────────────────────────────────────
          {
            id: 'us-2020-election-federal',
            category: 'dismissed',
            title: 'Federal 2020 election case',
            caseName: 'United States v. Donald J. Trump',
            court: 'U.S. District Court, District of Columbia',
            summary: 'Charged with conspiring to overturn the 2020 election results. The case never reached trial.',
            outcome: 'Dismissed at the special counsel\'s request after the 2024 election, under Justice Department policy against prosecuting a sitting president.',
            response: 'Trump pleaded not guilty.',
            status: 'closed',
            history: [
              ['2023-08-01', 'Indicted in Washington, D.C.'],
              ['2024-11-25', 'Dismissed at the special counsel\'s request.'],
            ],
            sources: [
              { label: 'Inquirer/AFP: how the federal cases ended (Nov. 2025)', url: 'https://globalnation.inquirer.net/300092/trump-election-interference-case-dismissed/amp' },
            ],
            verified: '2026-09-24',
          },
          {
            id: 'us-classified-documents',
            category: 'dismissed',
            title: 'Federal classified documents case',
            caseName: 'United States v. Donald J. Trump et al.',
            court: 'U.S. District Court, Southern District of Florida',
            summary: 'Charged with keeping classified documents after leaving office and obstructing efforts to retrieve them. The case never reached trial.',
            outcome: 'Dismissed by Judge Aileen Cannon, who ruled the special counsel\'s appointment unconstitutional. The special counsel dropped his appeal as to Trump after the 2024 election.',
            response: 'Trump pleaded not guilty.',
            status: 'closed',
            history: [
              ['2023-06-08', 'Indicted in Florida.'],
              ['2024-07-15', 'Dismissed by the trial judge.'],
              ['2024-11', 'Special counsel drops the appeal as to Trump.'],
            ],
            sources: [
              { label: 'Inquirer/AFP: how the federal cases ended (Nov. 2025)', url: 'https://globalnation.inquirer.net/300092/trump-election-interference-case-dismissed/amp' },
            ],
            verified: '2026-09-24',
            needsReview: 'Add a source that covers the July 2024 dismissal specifically.',
          },
          {
            id: 'georgia-2020-election',
            category: 'dismissed',
            title: 'Georgia 2020 election case',
            caseName: 'State of Georgia v. Donald John Trump et al.',
            court: 'Fulton County Superior Court',
            summary: 'Charged alongside 18 co-defendants in a racketeering case over efforts to overturn Georgia\'s 2020 results. Four co-defendants took plea deals.',
            outcome: 'Dismissed in full after the original prosecutor was disqualified and her replacement declined to proceed.',
            response: 'Trump pleaded not guilty. His attorney called the dismissal the end of a political persecution.',
            status: 'closed',
            history: [
              ['2023-08-14', 'Indicted in Fulton County.'],
              ['2024-12', 'Georgia Court of Appeals disqualifies District Attorney Fani Willis.'],
              ['2025-11-26', 'Judge Scott McAfee dismisses the case at the request of prosecutor Peter Skandalakis.'],
            ],
            sources: [
              { label: 'NBC News: case dropped (Nov. 2025)', url: 'https://www.nbcnews.com/politics/donald-trump/trump-georgia-election-interference-case-dropped-rcna246069' },
              { label: 'WABE: prosecutor\'s reasoning (Nov. 2025)', url: 'https://www.wabe.org/breaking-news-new-prosecutor-wont-pursue-charges-against-trump-and-others-in-georgia-election-interference-case/' },
            ],
            verified: '2026-09-24',
          },
        ],
      },
    ],
  };
})();
