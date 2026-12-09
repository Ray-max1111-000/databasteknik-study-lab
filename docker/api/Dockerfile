FROM python:3.12-slim
RUN pip install --no-cache-dir pymysql==1.1.1
WORKDIR /app
COPY server.py .
EXPOSE 8787
CMD ["python", "-u", "server.py"]
