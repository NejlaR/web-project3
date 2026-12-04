<?php

/**
 * @OA\Info(
 *     title="Aurora Shoes API",
 *     description="REST API for the Aurora Shoes application.",
 *     version="1.0.0"
 * )
 *
 * @OA\Server(
 *     url="http://localhost/web-project3/backend",
 *     description="Local API server"
 * )
 *
 * @OA\Get(
 *     path="/",
 *     tags={"Status"},
 *     summary="Check whether the API is running",
 *     @OA\Response(
 *         response=200,
 *         description="API is running",
 *         @OA\JsonContent(
 *             @OA\Property(
 *                 property="message",
 *                 type="string",
 *                 example="Aurora Shoes API is running"
 *             )
 *         )
 *     )
 * )
 */

/**
 * @OA\SecurityScheme(
 *     securityScheme="bearerAuth",
 *     type="http",
 *     scheme="bearer",
 *     bearerFormat="JWT"
 * )
 *
 * @OA\Post(
 *     path="/auth/register",
 *     tags={"Authentication"},
 *     summary="Register a customer",
 *     @OA\RequestBody(
 *         required=true,
 *         @OA\JsonContent(
 *             required={"full_name", "email", "password"},
 *             @OA\Property(property="full_name", type="string"),
 *             @OA\Property(property="email", type="string", format="email"),
 *             @OA\Property(property="password", type="string", format="password", minLength=8)
 *         )
 *     ),
 *     @OA\Response(response=201, description="Customer created"),
 *     @OA\Response(response=400, description="Invalid or duplicate account data")
 * )
 *
 * @OA\Post(
 *     path="/auth/login",
 *     tags={"Authentication"},
 *     summary="Sign in and receive a JWT",
 *     @OA\RequestBody(
 *         required=true,
 *         @OA\JsonContent(
 *             required={"email", "password"},
 *             @OA\Property(property="email", type="string", format="email"),
 *             @OA\Property(property="password", type="string", format="password")
 *         )
 *     ),
 *     @OA\Response(
 *         response=200,
 *         description="Signed in",
 *         @OA\JsonContent(
 *             @OA\Property(property="token", type="string"),
 *             @OA\Property(property="user", type="object")
 *         )
 *     ),
 *     @OA\Response(response=401, description="Invalid email or password")
 * )
 *
 * @OA\Get(
 *     path="/me",
 *     tags={"Authentication"},
 *     summary="Get the signed-in user's profile",
 *     @OA\Response(response=200, description="Current user profile")
 * )
 */
