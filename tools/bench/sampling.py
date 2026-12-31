# script_thread(text): the part of the output of sample(1) about the thread that runs the script. The others mostly wait.
import re
def script_thread(o):
    g=o.split('Call graph:',1)[-1].split('Total number in stack')[0]
    at=[m.start() for m in re.finditer(r'^    \d+ Thread_',g,re.M)]
    return g[at[0]:at[1]] if len(at)>1 else g
