FROM python:3.13-slim
WORKDIR /site
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY app.py index.html ./
COPY static ./static
ENV DATA_DIR=/data
VOLUME /data
EXPOSE 8080
CMD ["sh","-c","test -n \"$PUBLIC_URL\" && python -c \"import app;app.key('setup.txt')\" && exec waitress-serve --port=8080 app:app"]
