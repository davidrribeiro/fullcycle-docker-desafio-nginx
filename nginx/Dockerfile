FROM nginx:1.27-alpine

# Substitui a configuracao padrao pelo proxy reverso apontando para a aplicacao Node.js
RUN rm -f /etc/nginx/conf.d/default.conf
COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
