-- Directory listings: a database row for each seed listing in
-- src/lib/projects/seed.ts, so visitors can upvote and comment on them like
-- on team-submitted projects. The page content still comes from seed.ts; the
-- app takes only the id and the vote counts from these rows.
--
-- The rows have no owner. Nobody can edit or delete them through the API:
-- the owner policies compare owner_id with auth.uid(), which never equals
-- null. Signed-in users still cannot create ownerless rows, because the
-- insert policy requires owner_id = auth.uid(). When a seed listing is added
-- to seed.ts, add its row in a new migration.

alter table public.projects alter column owner_id drop not null;

-- Directory rows carry no team; submitted projects still need 1 to 8 members.
alter table public.projects drop constraint projects_team_valid;
alter table public.projects add constraint projects_team_valid
  check (
    (owner_id is null and team = '[]'::jsonb)
    or private.is_valid_project_team(team)
  );

comment on column public.projects.owner_id is
  'Builder who submitted the listing; null for directory (seed) listings.';

-- A team that already submitted a listing under the same slug keeps it.
insert into public.projects
  (slug, name, short_description, category, status, website_url, github_url, demo_url, team)
values
  ('blend', 'Blend', 'Liquidity protocol for creating and using isolated lending pools on Stellar.', 'defi', 'live', 'https://www.blend.capital', null, null, '[]'::jsonb),
  ('aquarius', 'Aquarius', 'Liquidity layer for Stellar with AMM pools and rewards voted on by AQUA holders.', 'defi', 'live', 'https://aqua.network', null, null, '[]'::jsonb),
  ('stellarx', 'StellarX', 'Trading interface for the Stellar decentralized exchange.', 'defi', 'live', 'https://www.stellarx.com', null, null, '[]'::jsonb),
  ('lobstr', 'LOBSTR', 'Mobile and web wallet for holding, sending and trading Stellar assets.', 'wallets', 'live', 'https://lobstr.co', null, null, '[]'::jsonb),
  ('varial', 'Varial', 'Non-custodial Stellar wallet for browser and mobile, formerly Freighter.', 'wallets', 'live', 'https://varialwallet.com/', 'https://github.com/stellar/freighter', null, '[]'::jsonb),
  ('stellar-laboratory', 'Stellar Laboratory', 'Web tool for building, signing and submitting Stellar transactions.', 'developer-tools', 'live', 'https://lab.stellar.org', null, null, '[]'::jsonb),
  ('stellarexpert', 'StellarExpert', 'Block explorer and analytics for Stellar accounts, assets and contracts.', 'analytics', 'live', 'https://stellar.expert', null, null, '[]'::jsonb),
  ('soroswap', 'Soroswap', 'Swap aggregator that routes each trade across Stellar DEXs and AMMs, with an API for apps.', 'defi', 'live', 'https://soroswap.finance', 'https://github.com/soroswap/core', null, '[]'::jsonb),
  ('reflector', 'Reflector', 'Decentralized price oracle for Stellar with feeds for fiat currencies, crypto tokens and Stellar assets.', 'infrastructure', 'live', 'https://reflector.network', 'https://github.com/reflector-network/reflector-contract', null, '[]'::jsonb),
  ('allbridge-core', 'Allbridge Core', 'Cross-chain bridge for moving stablecoins between Stellar and other blockchains.', 'infrastructure', 'live', 'https://core.allbridge.io', null, null, '[]'::jsonb),
  ('moneygram-ramps', 'MoneyGram Ramps', 'Cash on- and off-ramps for USDC at MoneyGram locations, for wallets and exchanges on Stellar.', 'anchors-ramps', 'live', 'https://xramps.moneygram.com', null, null, '[]'::jsonb),
  ('benji', 'Benji', 'Franklin Templeton''s platform for its tokenized U.S. government money fund, first launched on Stellar.', 'real-world-assets', 'live', 'https://digitalassets.franklintempleton.com/benji/', null, null, '[]'::jsonb),
  ('etherfuse', 'Etherfuse', 'Tokenized government bonds such as CETES and Treasuries, available on Stellar and other networks.', 'real-world-assets', 'live', 'https://etherfuse.com', null, null, '[]'::jsonb),
  ('beans', 'Beans', 'Money transfer app for sending funds worldwide wallet to wallet, with cash-out via MoneyGram.', 'payments', 'live', 'https://www.beansapp.com', null, null, '[]'::jsonb),
  ('stellar-wallets-kit', 'Stellar Wallets Kit', 'Library that lets apps support every Stellar wallet through one API.', 'developer-tools', 'live', 'https://stellarwalletskit.dev', 'https://github.com/Creit-Tech/Stellar-Wallets-Kit', null, '[]'::jsonb),
  ('mercury', 'Mercury', 'Indexer for Stellar that serves events and transactions and runs custom indexing logic.', 'developer-tools', 'live', 'https://mercurydata.app', null, null, '[]'::jsonb),
  ('albedo', 'Albedo', 'Web signer and keystore that lets Stellar apps request signatures without exposing secret keys.', 'wallets', 'live', 'https://albedo.link', 'https://github.com/stellar-expert/albedo', null, '[]'::jsonb),
  ('scopuly', 'Scopuly', 'Non-custodial Stellar wallet with trading, swaps, payments and liquidity pools.', 'wallets', 'live', 'https://scopuly.com', null, null, '[]'::jsonb),
  ('rabet', 'Rabet', 'Open-source browser extension wallet for managing Stellar assets and using Stellar apps.', 'wallets', 'live', 'https://rabet.io', 'https://github.com/rabetofficial/rabet-extension', null, '[]'::jsonb)
on conflict (slug) do nothing;
