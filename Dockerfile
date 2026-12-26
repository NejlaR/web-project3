FROM php:8.3-apache
COPY --from=composer:2 /usr/bin/composer /usr/local/bin/composer
RUN apt-get update && apt-get install -y --no-install-recommends ca-certificates unzip \
    && docker-php-ext-install pdo_mysql && a2enmod rewrite \
    && cp "$PHP_INI_DIR/php.ini-production" "$PHP_INI_DIR/php.ini"
WORKDIR /var/www/html/backend
COPY backend/composer.json backend/composer.lock ./
RUN composer install --no-dev --prefer-dist --no-interaction --no-scripts
COPY backend/ ./
COPY deploy/config.php config/config.php
COPY frontend/ ../frontend/
COPY database/aurora_shoes.sql deploy/init.php /var/www/
COPY deploy/apache.conf /etc/apache2/conf-enabled/aurora.conf
RUN mkdir -p logs && chown www-data logs && php -m | grep -qx curl
WORKDIR /var/www/html
EXPOSE 80
CMD ["sh", "-c", "php /var/www/init.php && exec apache2-foreground"]
