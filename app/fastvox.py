"""Speed-up for VoxCPM2 on AMD: replay recorded GPU graphs instead of launching each small op from Python."""
import torch
def record(fn, *examples):
    static=[e.clone() for e in examples]
    for _ in range(2): fn(*static)
    torch.cuda.synchronize()
    g=torch.cuda.CUDAGraph()
    with torch.cuda.graph(g): out=fn(*static)
    def replay(*args):
        for s,a in zip(static,args): s.copy_(a)
        g.replay()
        return out.clone()
    replay.keep=(fn,static)  # graph reads these buffers by address; must stay allocated
    return replay
def speed_up(tm, cache_len=1024):
    dt=next(tm.base_lm.parameters()).dtype; dev=tm.device
    for lm in (tm.base_lm,tm.residual_lm): lm.setup_cache(1,cache_len,dev,dt)
    dec=tm.feat_decoder; graphs={}
    def decoder(mu,n_timesteps,patch_size,cond,temperature=1.0,cfg_value=1.0,sway_sampling_coef=1.0,use_cfg_zero_star=True):
        z=torch.randn((mu.shape[0],dec.in_channels,patch_size),device=mu.device,dtype=mu.dtype)*temperature
        k=('d',n_timesteps,cfg_value,tuple(cond.shape))
        if k not in graphs:
            ts=torch.linspace(1,0,n_timesteps+1,device=mu.device,dtype=mu.dtype)
            ts=ts+sway_sampling_coef*(torch.cos(torch.pi/2*ts)-1+ts)
            graphs[k]=record(lambda z,mu,cond:dec.solve_euler(x=z,t_span=ts,mu=mu,cond=cond,cfg_value=cfg_value,use_cfg_zero_star=use_cfg_zero_star),z,mu,cond)
        return graphs[k](z,mu,cond)
    dec.forward=decoder
    for lm in (tm.base_lm,tm.residual_lm):
        orig=lm.forward_step
        def step(x,pos,orig=orig,key=id(lm)):
            if key not in graphs: graphs[key]=record(orig,x,pos)
            return graphs[key](x,pos)
        lm.forward_step=step
    enc=tm.feat_encoder; raw=enc.forward
    def encoder(x):
        if x.shape[1]!=1: return raw(x)
        if 'enc' not in graphs: graphs['enc']=record(raw,x)
        return graphs['enc'](x)
    enc.forward=encoder


def fixed_shapes(tm, bucket=48):
    """The AMD driver compiles each new audio length once (seconds each). Pad to a few lengths so that stays rare."""
    vae = tm.audio_vae; raw = vae.decode
    def decode(z, *a, **k):
        n = z.shape[-1]; b = bucket if n <= 8 * bucket else 4 * bucket; m = -(-n // b) * b      # whole paragraphs are long: even fewer lengths
        out = raw(torch.nn.functional.pad(z, (0, m - n)), *a, **k)
        return out[..., :out.shape[-1] // m * n]
    vae.decode = decode
