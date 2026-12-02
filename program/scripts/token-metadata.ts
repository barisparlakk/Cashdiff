// Gives the test USDC mint a name, symbol and logo in wallets (Metaplex token metadata).
// Without it, Phantom shows the mint as "Unknown Token" with the symbol "null".
// Safe to re-run: creates the metadata account the first time, updates it when NAME, SYMBOL
// or URI below change, and does nothing when they already match.
//
//   anchor run token-metadata --provider.cluster devnet
//
// Signs with the admin wallet (~/.config/solana/id.json), which is the mint authority.
// DRY_RUN=1 simulates the transaction on devnet instead of sending it; it needs no key.
// The URI's JSON and logo are served by the web app from web/public/token/. Deploy those
// first: wallets cache the metadata, and an image that fails to load can stay missing a while.
import {
  Connection,
  Keypair,
  PublicKey,
  SystemProgram,
  SYSVAR_RENT_PUBKEY,
  Transaction,
  TransactionInstruction,
  TransactionMessage,
  VersionedTransaction,
  sendAndConfirmTransaction,
} from "@solana/web3.js";
import * as fs from "fs";
import * as os from "os";
import * as path from "path";

export type TokenInfo = { name: string; symbol: string; uri: string };

export const TOKEN: TokenInfo = {
  name: "CashDiff Test USDC", // max 32 bytes
  symbol: "USDC", // max 10 bytes
  uri: "https://www.cashdiff.com/token/usdc.json", // max 200 bytes
};

export const TOKEN_METADATA_PROGRAM = new PublicKey("metaqbxxUerdq28cj1RbAWkYQm3ybzjb6a8bt518x1s");
const CREATE_METADATA_ACCOUNT_V3 = 33;
const UPDATE_METADATA_ACCOUNT_V2 = 15;

export function metadataAddress(mint: PublicKey): PublicKey {
  return PublicKey.findProgramAddressSync(
    [Buffer.from("metadata"), TOKEN_METADATA_PROGRAM.toBuffer(), mint.toBuffer()],
    TOKEN_METADATA_PROGRAM,
  )[0];
}

// Borsh encoding, just what the two instructions need.
const u8 = (n: number) => Buffer.from([n]);
const u16 = (n: number) => {
  const b = Buffer.alloc(2);
  b.writeUInt16LE(n);
  return b;
};
const str = (s: string) => {
  const bytes = Buffer.from(s, "utf8");
  const len = Buffer.alloc(4);
  len.writeUInt32LE(bytes.length);
  return Buffer.concat([len, bytes]);
};
const NONE = u8(0);
const some = (b: Buffer) => Buffer.concat([u8(1), b]);

// DataV2: name, symbol, uri, seller fee (0), and no creators, collection or uses.
const dataV2 = (t: TokenInfo) =>
  Buffer.concat([str(t.name), str(t.symbol), str(t.uri), u16(0), NONE, NONE, NONE]);

export function createIx(mint: PublicKey, authority: PublicKey, t: TokenInfo) {
  return new TransactionInstruction({
    programId: TOKEN_METADATA_PROGRAM,
    keys: [
      { pubkey: metadataAddress(mint), isSigner: false, isWritable: true },
      { pubkey: mint, isSigner: false, isWritable: false },
      { pubkey: authority, isSigner: true, isWritable: false }, // mint authority
      { pubkey: authority, isSigner: true, isWritable: true }, // payer
      { pubkey: authority, isSigner: true, isWritable: false }, // update authority
      { pubkey: SystemProgram.programId, isSigner: false, isWritable: false },
      { pubkey: SYSVAR_RENT_PUBKEY, isSigner: false, isWritable: false },
    ],
    // data, is_mutable = true (so the URI can change later), no collection details
    data: Buffer.concat([u8(CREATE_METADATA_ACCOUNT_V3), dataV2(t), u8(1), NONE]),
  });
}

export function updateIx(mint: PublicKey, authority: PublicKey, t: TokenInfo) {
  return new TransactionInstruction({
    programId: TOKEN_METADATA_PROGRAM,
    keys: [
      { pubkey: metadataAddress(mint), isSigner: false, isWritable: true },
      { pubkey: authority, isSigner: true, isWritable: false }, // update authority
    ],
    // new data; keep the update authority, primary sale flag and mutability
    data: Buffer.concat([u8(UPDATE_METADATA_ACCOUNT_V2), some(dataV2(t)), NONE, NONE, NONE]),
  });
}

// Reads the start of a metadata account. Metaplex pads the strings with NUL bytes.
export function readMetadata(data: Buffer) {
  const updateAuthority = new PublicKey(data.subarray(1, 33));
  let o = 65; // after key, update authority and mint
  const next = () => {
    const len = data.readUInt32LE(o);
    const s = data.subarray(o + 4, o + 4 + len).toString("utf8").replace(/\0+$/, "");
    o += 4 + len;
    return s;
  };
  return { updateAuthority, name: next(), symbol: next(), uri: next() };
}

// Runs the instructions on the cluster without signatures and returns the metadata after them.
export async function simulate(
  conn: Connection,
  payer: PublicKey,
  mint: PublicKey,
  ixs: TransactionInstruction[],
) {
  const { blockhash } = await conn.getLatestBlockhash();
  const message = new TransactionMessage({
    payerKey: payer,
    recentBlockhash: blockhash,
    instructions: ixs,
  }).compileToV0Message();
  const res = await conn.simulateTransaction(new VersionedTransaction(message), {
    sigVerify: false,
    replaceRecentBlockhash: true,
    accounts: { encoding: "base64", addresses: [metadataAddress(mint).toBase58()] },
  });
  if (res.value.err) {
    console.error((res.value.logs ?? []).join("\n"));
    throw new Error(`Simulation failed: ${JSON.stringify(res.value.err)}`);
  }
  const account = res.value.accounts?.[0];
  if (!account) throw new Error("Simulation returned no metadata account");
  return readMetadata(Buffer.from(account.data[0], "base64"));
}

async function warnIfUriNotLive(uri: string) {
  try {
    const res = await fetch(uri);
    const json = res.ok ? await res.json() : null;
    if (json?.image && (await fetch(json.image)).ok) return;
    console.warn(`Warning: ${uri} or its image isn't live yet. Deploy web/ so wallets can load the logo.`);
  } catch (e) {
    console.warn(`Warning: couldn't load ${uri} (${(e as Error).message}).`);
  }
}

async function main() {
  const rpc = process.env.ANCHOR_PROVIDER_URL || "https://api.devnet.solana.com";
  const dryRun = process.env.DRY_RUN === "1";
  const conn = new Connection(rpc, "confirmed");
  const devnet = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "devnet.json"), "utf8"));
  const mint = new PublicKey(devnet.usdcMint);
  const metadata = metadataAddress(mint);

  const existing = await conn.getAccountInfo(metadata);
  const current = existing ? readMetadata(existing.data) : null;
  if (
    current &&
    current.name === TOKEN.name &&
    current.symbol === TOKEN.symbol &&
    current.uri === TOKEN.uri
  ) {
    console.log("Token metadata is already up to date:", metadata.toBase58());
    return;
  }

  // Creating needs the mint authority; updating needs the metadata's update authority.
  let authority: PublicKey;
  if (current) {
    authority = current.updateAuthority;
  } else {
    const mintAccount = await conn.getAccountInfo(mint);
    if (!mintAccount) throw new Error(`Mint ${mint.toBase58()} not found on ${rpc}`);
    // SPL mint layout: COption<Pubkey> mint_authority comes first (u32 tag, then 32 bytes).
    if (mintAccount.data.readUInt32LE(0) !== 1) throw new Error("The mint has no mint authority");
    authority = new PublicKey(mintAccount.data.subarray(4, 36));
  }
  const ix = current ? updateIx(mint, authority, TOKEN) : createIx(mint, authority, TOKEN);
  const action = current ? "Update" : "Create";

  await warnIfUriNotLive(TOKEN.uri);

  if (dryRun) {
    const after = await simulate(conn, authority, mint, [ix]);
    console.log(`Dry run OK. ${action} as ${authority.toBase58()} would leave:`, {
      metadata: metadata.toBase58(),
      name: after.name,
      symbol: after.symbol,
      uri: after.uri,
    });
    return;
  }

  const walletPath = process.env.ANCHOR_WALLET || path.join(os.homedir(), ".config/solana/id.json");
  const wallet = Keypair.fromSecretKey(
    Uint8Array.from(JSON.parse(fs.readFileSync(walletPath, "utf8"))),
  );
  if (!wallet.publicKey.equals(authority)) {
    throw new Error(
      `${walletPath} is ${wallet.publicKey.toBase58()}, but the ${current ? "update" : "mint"} ` +
        `authority is ${authority.toBase58()}. Run this with the admin wallet.`,
    );
  }
  const sig = await sendAndConfirmTransaction(conn, new Transaction().add(ix), [wallet]);
  console.log(`${action}d token metadata ${metadata.toBase58()}`);
  console.log(`https://explorer.solana.com/tx/${sig}?cluster=devnet`);
}

if (require.main === module) {
  main().catch((e) => {
    console.error(e);
    process.exit(1);
  });
}
