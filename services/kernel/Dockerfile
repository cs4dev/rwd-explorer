FROM python:3.13-slim
WORKDIR /srv
COPY requirements.txt .
RUN pip install --no-cache-dir --requirement requirements.txt
COPY rwd_query.py rwd_compare.py /srv/
ENV PYTHONPATH=/srv PYTHONUNBUFFERED=1
RUN useradd --create-home kernel
USER kernel
EXPOSE 8888
# The token comes from KG_AUTH_TOKEN. Rate limits are off because Jupyter drops output
# when they are hit, and a result must never be cut short silently.
CMD ["jupyter", "kernelgateway", "--KernelGatewayApp.ip=0.0.0.0", "--KernelGatewayApp.port=8888", \
     "--MappingKernelManager.cull_idle_timeout=900", "--MappingKernelManager.cull_interval=60", \
     "--ZMQChannelsWebsocketConnection.iopub_msg_rate_limit=0", \
     "--ZMQChannelsWebsocketConnection.iopub_data_rate_limit=0"]
