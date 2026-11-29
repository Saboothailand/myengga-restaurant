#!/usr/bin/env python3
"""Package committed main and launchers, never working-tree secrets or operational data."""
import argparse, hashlib, json, pathlib, shutil, subprocess, zipfile

repo=pathlib.Path(__file__).resolve().parents[1]
def sha256(file):
    digest=hashlib.sha256()
    with file.open('rb') as stream:
        for chunk in iter(lambda:stream.read(1024*1024),b''):digest.update(chunk)
    return digest.hexdigest()
def git(*args):return subprocess.check_output(['git',*args],cwd=repo,text=True).strip()
parser=argparse.ArgumentParser();parser.add_argument('--output',required=True);parser.add_argument('--worker-version',required=True);args=parser.parse_args()
if git('status','--porcelain','--untracked-files=no'):raise SystemExit('Commit tracked changes before packaging.')
commit=git('rev-parse','HEAD')
if commit!=git('rev-parse','main'):raise SystemExit('Package main only.')
for line in git('rev-list','--objects','main').splitlines():
    _,_,name=line.partition(' ')
    if name and any(part in {'.local','.wrangler','.dev.vars','wrangler.local.json'} or part.startswith('.dev.vars.') for part in pathlib.PurePosixPath(name).parts):raise SystemExit('Private data path exists in Git history; do not package it.')
out=pathlib.Path(args.output).resolve();out.mkdir(parents=True,exist_ok=True)
directory=out/'myengga-codex-install'
if directory.exists():raise SystemExit('Output directory already exists; use a new output path.')
directory.mkdir()
bundle=directory/'myengga-source.bundle'
subprocess.run(['git','bundle','create',str(bundle),'main'],cwd=repo,check=True)
for name in ['Install.command','Install.cmd','install.mjs','README-KO.md','INSTALL-VERIFICATION.md']:shutil.copy2(repo/'handoff'/name,directory/name)
(directory/'Install.command').chmod(0o755)
manifest={'project':'myengga-restaurant','commit':commit,'branch':'main','repository':git('remote','get-url','origin'),'production':'https://myengga.m31.app','workerVersion':args.worker_version,'bundleSha256':sha256(bundle),'verification':{'automatedTests':48,'nodeRequired':'>=22.13.0','installerVerification':'See INSTALL-VERIFICATION.md; source clone/build/tests and local migration verified on macOS. Windows launcher supplied; not executed on Windows.'},'excluded':['.dev.vars*','Cloudflare tokens','local D1/R2 state','operational database exports','real staff/reservations/payroll/orders','node_modules','untracked references/ and download_v2.py']}
(directory/'MANIFEST.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n')
checksum=''.join(sha256(p)+'  '+p.name+'\n' for p in sorted(directory.iterdir()) if p.is_file())
(directory/'SHA256SUMS.txt').write_text(checksum)
archive=out/'myengga-codex-install.zip'
with zipfile.ZipFile(archive,'w',compression=zipfile.ZIP_DEFLATED,compresslevel=6) as zipped:
    for file in sorted(directory.iterdir()):zipped.write(file,arcname='myengga-codex-install/'+file.name)
(out/'myengga-codex-install.zip.sha256').write_text(sha256(archive)+'  '+archive.name+'\n')
print(json.dumps({'archive':str(archive),'bytes':archive.stat().st_size,'commit':commit},ensure_ascii=False))
